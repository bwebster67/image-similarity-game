"""Self-authored inputs only; no licensed data or network needed."""
from pathlib import Path
import pytest
from PIL import Image
from matchbox_data.common import file_digest, write_json

@pytest.fixture
def inputs(tmp_path):
    csv = tmp_path / 'vectors.csv'
    csv.write_text('id,x,y\nbeta,2,3\nalpha,-0.25,1\n', encoding='utf-8')
    images = tmp_path / 'images'
    images.mkdir()
    Image.new('RGB', (80, 40), 'red').save(images / 'alpha.png')
    Image.new('RGB', (40, 80), 'blue').save(images / 'beta.png')
    profile = {
        'schemaVersion': 1, 'profileId': 'synthetic-test', 'profileVersion': 'v1',
        'sourceVersion': 'self-authored-v1', 'expectedSha256': file_digest(csv),
        'idColumn': 'id', 'dimensions': 2, 'dimensionColumns': ['x', 'y'], 'expectedRows': 2,
        'coordinatePolicy': 'signed',
        'metricConfig': {'operation': 'dot', 'normalization': 'none', 'quantization': {
            'version': 'signed-half-away-q1000-v1', 'scale': 1000, 'rule': 'half-away-from-zero'}},
        'imageSettings': {'maxEdge': 64, 'quality': 80, 'maxPixels': 100000, 'maxSourceBytes': 1000000},
    }
    artifact = {'rightsId': 'self-authored', 'status': 'approved', 'license': 'Self-authored test fixture',
                'allowLocalUse': True, 'allowRedistribution': True, 'allowDerivatives': True,
                'source': 'Created in test', 'attribution': 'Matchbox test authors', 'evidence': 'This test',
                'reviewer': 'Test author', 'reviewDate': '2026-11-27'}
    rights = {'schemaVersion': 1, 'ownerPublicReleaseApproved': False,
              **{name: dict(artifact) for name in ('images', 'embedding', 'mapping', 'dimensionLabels', 'derivedWeights')}}
    review = {'schemaVersion': 1, 'reviewer': 'Test author', 'reviewDate': '2026-11-27',
              'decisions': [{'conceptId': 'alpha', 'sourceSha256': file_digest(images / 'alpha.png'), 'status': 'approved', 'reason': 'Original solid test image.'}]}
    paths = {'embedding_path': csv, 'image_root': images, 'profile_path': tmp_path / 'profile.json',
             'rights_path': tmp_path / 'rights.json', 'review_path': tmp_path / 'review.json', 'output': tmp_path / 'catalog'}
    def save():
        profile['expectedSha256'] = file_digest(csv)
        write_json(paths['profile_path'], profile)
        write_json(paths['rights_path'], rights)
        write_json(paths['review_path'], review)
    save()
    return paths, profile, rights, review, save
