import json
import shutil
import subprocess
import sys
import zipfile

import numpy as np
import pytest
from PIL import Image, ImageCms

from matchbox_data.catalog import import_catalog, validate_catalog
from matchbox_data.common import ImportFailure, file_digest, inside, read_object, validate_schema, write_json
from matchbox_data.embeddings import load_embeddings, load_profile
from matchbox_data.images import inventory_images, preprocess_image
from matchbox_data.rights import check_rights


def test_signed_vectors_preserve_values_and_sort_ids(inputs):
    paths, profile, _, _, _ = inputs
    table = load_embeddings(paths['embedding_path'], profile)
    assert table.concept_ids == ('alpha', 'beta')
    np.testing.assert_array_equal(table.vectors, [[-.25, 1], [2, 3]])
    assert not table.vectors.flags.writeable
    assert table.negative_coordinates == 1


def test_different_profile_dimensions_and_column_order(inputs):
    paths, profile, _, _, save = inputs
    paths['embedding_path'].write_text('z,y,key,x\n3,2,beta,1\n6,5,alpha,-4\n')
    profile.update(idColumn='key', dimensions=3, dimensionColumns=['x', 'z', 'y'])
    save()
    table = load_embeddings(paths['embedding_path'], load_profile(paths['profile_path']))
    np.testing.assert_array_equal(table.vectors, [[-4, 6, 5], [1, 3, 2]])


@pytest.mark.parametrize('body,match', [
    ('id,x,y\nalpha,1,2\nalpha,3,4\n', 'Duplicate'),
    ('id,x,y\nalpha,nan,2\nbeta,3,4\n', 'Nonfinite'),
    ('id,x,y\nalpha,inf,2\nbeta,3,4\n', 'Nonfinite'),
    ('id,x,y\nalpha,0,-0\nbeta,3,4\n', 'Zero vector'),
    ('id,x,y\nalpha,no,2\nbeta,3,4\n', 'Nonnumeric'),
    ('id,x,y\n../alpha,1,2\nbeta,3,4\n', 'Unsafe'),
    ('id,x,y\n,1,2\nbeta,3,4\n', 'Unsafe'),
    ('id,x,y\nalpha,1\nbeta,3,4\n', 'field count'),
    ('id,x,x\nalpha,1,2\nbeta,3,4\n', 'header'),
    ('id,x,z\nalpha,1,2\nbeta,3,4\n', 'header'),
    ('id,x,y\nalpha,1,2\n', 'count'),
    ('id,x,y\nalpha,1,2\nbeta,3,4\ngamma,5,6\n', 'more concepts'),
])
def test_invalid_csv(inputs, body, match):
    paths, profile, _, _, save = inputs
    paths['embedding_path'].write_text(body)
    save()
    with pytest.raises(ImportFailure, match=match):
        load_embeddings(paths['embedding_path'], profile)


def test_hash_and_profile_numeric_policy(inputs):
    paths, profile, _, _, _ = inputs
    profile['expectedSha256'] = '0' * 64
    with pytest.raises(ImportFailure, match='checksum'):
        load_embeddings(paths['embedding_path'], profile)
    profile['expectedSha256'] = file_digest(paths['embedding_path'])
    profile['coordinatePolicy'] = 'nonnegative'
    with pytest.raises(ImportFailure, match='Negative'):
        load_embeddings(paths['embedding_path'], profile)


@pytest.mark.parametrize('change', [{'dimensions': 3}, {'dimensionColumns': ['x', 'x']}, {'idColumn': 'x'}, {'coordinatePolicy': 'guess'}, {'extra': True}])
def test_profile_rejects_inconsistent_declarations(inputs, change):
    paths, profile, _, _, _ = inputs
    profile.update(change)
    write_json(paths['profile_path'], profile)
    with pytest.raises(ImportFailure):
        load_profile(paths['profile_path'])


def test_catalog_roundtrip_reproducible_and_immutable(inputs):
    paths, _, _, _, _ = inputs
    catalog = import_catalog(**paths)
    assert catalog['counts'] == dict(concepts=2, images=2, decoded=2, eligible=1, unreviewed=1, excluded=0, duplicateConcepts=0)
    assert validate_catalog(paths['output'] / 'catalog.json') == catalog
    first = paths['output']
    paths['output'] = first.with_name('repeat')
    assert import_catalog(**paths) == catalog
    for file in first.rglob('*'):
        if file.is_file():
            assert file.read_bytes() == (paths['output'] / file.relative_to(first)).read_bytes()
    with pytest.raises(ImportFailure, match='already exists'):
        import_catalog(**paths)


@pytest.mark.parametrize('case', ['missing', 'extra', 'ambiguous', 'unknown-review', 'duplicate-review'])
def test_exact_join_and_review_fail_before_publishing(inputs, case):
    paths, _, _, review, save = inputs
    if case == 'missing':
        (paths['image_root'] / 'beta.png').unlink()
    elif case == 'extra':
        Image.new('RGB', (8, 8)).save(paths['image_root'] / 'gamma.png')
    elif case == 'ambiguous':
        Image.new('RGB', (8, 8)).save(paths['image_root'] / 'alpha.jpg')
    elif case == 'unknown-review':
        review['decisions'][0]['conceptId'] = 'unknown'
    else:
        review['decisions'].append(dict(review['decisions'][0]))
    save()
    with pytest.raises(ImportFailure):
        import_catalog(**paths)
    assert not paths['output'].exists()
    assert not list(paths['output'].parent.glob('.matchbox-import-*'))


def test_corrupt_image_is_recorded_and_ineligible(inputs):
    paths, _, _, review, save = inputs
    review['decisions'] = []
    save()
    (paths['image_root'] / 'alpha.png').write_bytes(b'corrupt')
    catalog = import_catalog(**paths)
    assert catalog['counts']['excluded'] == 1
    assert catalog['counts']['eligible'] == 0
    assert catalog['rejections'][0]['conceptId'] == 'alpha'
    validate_catalog(paths['output'] / 'catalog.json')


def test_duplicate_processed_images_are_excluded(inputs):
    paths, _, _, _, _ = inputs
    shutil.copyfile(paths['image_root'] / 'alpha.png', paths['image_root'] / 'beta.png')
    catalog = import_catalog(**paths)
    assert catalog['counts']['duplicateConcepts'] == 2
    assert catalog['counts']['excluded'] == 2
    assert catalog['counts']['eligible'] == 0


def test_explicit_exclusion(inputs):
    paths, _, _, review, save = inputs
    review['decisions'][0].update(status='excluded', reason='Ambiguous concept.')
    save()
    assert import_catalog(**paths)['counts']['eligible'] == 0


def test_owner_approval_includes_entire_local_collection(inputs):
    paths, _, _, review, save = inputs
    # Owner inclusion approval is distinct from individual visual inspection.
    review['reviewer'] = 'Owner authorization; content review deferred'
    review['decisions'] = [
        {'conceptId': concept_id, 'sourceSha256': file_digest(paths['image_root'] / f'{concept_id}.png'),
         'status': 'approved', 'reason': 'Owner includes all supplied images pending later content review.'}
        for concept_id in ('alpha', 'beta')
    ]
    save()
    catalog = import_catalog(**paths)
    assert catalog['counts']['eligible'] == 2
    assert catalog['counts']['excluded'] == 0
    assert catalog['counts']['unreviewed'] == 0
    assert all(asset['eligible'] for asset in catalog['assets'])
    assert not catalog['publicReleaseApproved']
    assert not catalog['rights']['ownerPublicReleaseApproved']
    assert validate_catalog(paths['output'] / 'catalog.json') == catalog


@pytest.mark.parametrize('artifact', ['images', 'embedding', 'mapping', 'dimensionLabels', 'derivedWeights'])
@pytest.mark.parametrize('status', ['unknown', 'rejected'])
def test_independent_rights_fail_closed(inputs, artifact, status):
    paths, _, rights, _, save = inputs
    rights[artifact]['status'] = status
    save()
    with pytest.raises(ImportFailure, match=artifact):
        import_catalog(**paths)
    assert not paths['output'].exists()


def test_local_only_and_public_approval(inputs):
    _, _, rights, _, _ = inputs
    check_rights(rights)
    with pytest.raises(ImportFailure, match='Owner'):
        check_rights(rights, 'public')
    rights['ownerPublicReleaseApproved'] = True
    rights['mapping']['status'] = 'local-only'
    check_rights(rights)
    with pytest.raises(ImportFailure, match='mapping'):
        check_rights(rights, 'public')
    rights['mapping']['status'] = 'approved'
    rights['embedding']['allowDerivatives'] = False
    with pytest.raises(ImportFailure, match='embedding'):
        check_rights(rights)


@pytest.mark.parametrize('relative', ['../x', '/x', 'a/../x', 'a\\x', 'C:/x', 'a//x', './x', 'https://x'])
def test_unsafe_references(tmp_path, relative):
    with pytest.raises(ImportFailure):
        inside(tmp_path, relative)


def test_archives_are_never_extracted(tmp_path):
    archive = tmp_path / 'unsafe.zip'
    with zipfile.ZipFile(archive, 'w') as bundle:
        bundle.writestr('../escape.png', b'not an image')
    with pytest.raises(ImportFailure, match='extracted directory'):
        inventory_images(archive)
    assert not (tmp_path.parent / 'escape.png').exists()


def test_image_orientation_metadata_color_and_repeat(inputs, tmp_path):
    paths, profile, _, _, _ = inputs
    settings = profile['imageSettings']
    destination = tmp_path / 'processed'
    (destination / 'assets').mkdir(parents=True)
    source = paths['image_root'] / 'alpha.png'
    exif = Image.Exif()
    exif[274] = 6
    exif[270] = 'private metadata'
    icc = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
    Image.new('RGB', (80, 40), 'green').save(source, exif=exif, icc_profile=icc)
    result = preprocess_image(source, destination, settings)
    assert (result['width'], result['height']) == (32, 64)
    assert result['exifTransposed'] and result['iccConverted']
    assert preprocess_image(source, destination, settings) == result
    with Image.open(destination / result['imagePath']) as image:
        assert not image.getexif() and not image.info.get('icc_profile')
    Image.new('RGBA', (8, 10), (255, 0, 0, 0)).save(source)
    result = preprocess_image(source, destination, settings)
    assert (result['width'], result['height']) == (8, 10)
    with Image.open(destination / result['imagePath']) as image:
        assert min(image.convert('RGB').getpixel((0, 0))) >= 250


@pytest.mark.parametrize('limit,value', [('maxPixels', 100), ('maxSourceBytes', 1)])
def test_image_resource_limits(inputs, limit, value):
    paths, profile, _, _, _ = inputs
    settings = dict(profile['imageSettings'], **{limit: value})
    with pytest.raises(ImportFailure, match='limit'):
        preprocess_image(paths['image_root'] / 'alpha.png', paths['output'], settings)


@pytest.mark.parametrize('mutation', ['asset', 'vectors', 'provenance', 'missing', 'extra', 'counts', 'eligible', 'review', 'source', 'path', 'schema'])
def test_catalog_tampering_rejected(inputs, mutation):
    paths, _, _, _, _ = inputs
    catalog = import_catalog(**paths)
    output = paths['output']
    if mutation in ('asset', 'missing'):
        asset = output / catalog['assets'][0]['imagePath']
        asset.unlink() if mutation == 'missing' else asset.write_bytes(b'corrupted')
    elif mutation == 'vectors':
        (output / 'vectors.npy').write_bytes(b'bad')
    elif mutation == 'provenance':
        (output / 'provenance.json').write_text('{}')
    elif mutation == 'extra':
        (output / 'private.txt').write_text('must never enter bundle')
    elif mutation == 'counts':
        catalog['counts']['eligible'] += 1
    elif mutation == 'eligible':
        catalog['assets'][1]['eligible'] = True
    elif mutation == 'review':
        catalog['assets'][0]['reviewReason'] = 'Forged'
    elif mutation == 'source':
        catalog['assets'][0]['sourceBytes'] += 1
    elif mutation == 'path':
        catalog['assets'][0]['imagePath'] = '../escape.webp'
    else:
        catalog['schemaVersion'] = 999
    write_json(output / 'catalog.json', catalog)
    with pytest.raises((ImportFailure, OSError)):
        validate_catalog(output / 'catalog.json')


def test_cli_import_validate_and_public_denial(inputs):
    paths, _, _, _, _ = inputs
    command = [sys.executable, '-m', 'matchbox_data', 'import']
    for flag, key in [('embedding', 'embedding_path'), ('images', 'image_root'), ('embedding-profile', 'profile_path'), ('rights', 'rights_path'), ('review', 'review_path'), ('output', 'output')]:
        command.extend(['--' + flag, str(paths[key])])
    imported = subprocess.run(command, capture_output=True, text=True)
    assert imported.returncode == 0, imported.stderr
    command = [sys.executable, '-m', 'matchbox_data', 'validate', '--catalog', str(paths['output'] / 'catalog.json')]
    assert subprocess.run(command, capture_output=True).returncode == 0
    denied = subprocess.run(command + ['--release-profile', 'public'], capture_output=True, text=True)
    assert denied.returncode == 2 and 'Owner public-release' in denied.stderr


def test_packaged_schemas_are_valid():
    from jsonschema import Draft202012Validator
    import matchbox_data
    from pathlib import Path
    for path in (Path(matchbox_data.__file__).parent / 'schemas').glob('*.json'):
        Draft202012Validator.check_schema(read_object(path))


def test_shared_python_example_contract():
    from pathlib import Path
    example = read_object(Path('tests/fixtures/import-contract-v1.json'))
    validate_schema(example['catalog'], 'import-catalog-v1.schema.json')
    validate_schema(example['provenance'], 'import-provenance-v1.schema.json')
    assert example['catalog']['embedding']['profileSha256'] == example['provenance']['profileSha256']


def test_malformed_csv_syntax(inputs):
    paths, profile, _, _, save = inputs
    paths['embedding_path'].write_text('id,x,y\n"alpha,1,2\nbeta,3,4\n')
    save()
    with pytest.raises(ImportFailure, match='Malformed CSV'):
        load_embeddings(paths['embedding_path'], profile)


def test_output_cannot_pollute_source(inputs):
    paths, _, _, _, _ = inputs
    paths['output'] = paths['image_root'] / 'output'
    with pytest.raises(ImportFailure, match='inside the source'):
        import_catalog(**paths)


def test_public_validation_rejects_local_catalog_even_with_rights_approval(inputs):
    paths, _, rights, _, save = inputs
    rights['ownerPublicReleaseApproved'] = True
    save()
    import_catalog(**paths)
    with pytest.raises(ImportFailure, match='not public export bundles'):
        validate_catalog(paths['output'] / 'catalog.json', 'public')


def test_changed_image_requires_new_visual_review(inputs):
    paths, _, _, _, _ = inputs
    Image.new('RGB', (80, 40), 'purple').save(paths['image_root'] / 'alpha.png')
    with pytest.raises(ImportFailure, match='current image bytes'):
        import_catalog(**paths)
    assert not paths['output'].exists()
    assert not list(paths['output'].parent.glob('.matchbox-import-*'))
