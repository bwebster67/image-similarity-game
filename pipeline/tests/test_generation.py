"""Synthetic full-pipeline tests: no licensed inputs, credentials or network."""
from itertools import combinations
from pathlib import Path
import csv
import subprocess
import sys

import numpy as np
from PIL import Image
import pytest

from matchbox_data.catalog import import_catalog
from matchbox_data.common import ImportFailure, file_digest, read_object, write_json, canonical_bytes, digest
from matchbox_data.generation import generate, validate_generation, make_puzzle
from matchbox_data.metric import compute_metric
from matchbox_data.bundles import export_bundle, validate_bundle
from matchbox_data.puzzles import validate_puzzle


@pytest.fixture
def corpus(inputs):
    paths, profile, rights, review, save = inputs
    rng=np.random.default_rng(42)
    values=rng.normal(size=(16,3))
    with paths['embedding_path'].open('w',encoding='utf-8',newline='') as stream:
        writer=csv.writer(stream);writer.writerow(['id','x','y','z'])
        for i,vector in enumerate(values): writer.writerow([f'object-{i:02}',*vector])
    for image in paths['image_root'].glob('*'): image.unlink()
    for i in range(16): Image.new('RGB',(40,32),(i*13,30,200-i*7)).save(paths['image_root']/f'object-{i:02}.png')
    profile.update(dimensions=3,dimensionColumns=['x','y','z'],expectedRows=16)
    review['decisions']=[{'conceptId':f'object-{i:02}','sourceSha256':file_digest(paths['image_root']/f'object-{i:02}.png'),'status':'approved','reason':'Self-authored synthetic image; permitted for tests.'} for i in range(16)]
    save()
    catalog=import_catalog(**paths)
    config={'schemaVersion':1,'seed':321,'countPerStrategy':3,'boardSize':8,'neighborhoodSize':8,'reviewCount':4}
    config_path=paths['output'].parent/'generation-config.json';write_json(config_path,config)
    generation=paths['output'].parent/'generation'
    return paths,catalog,config,config_path,generation,rights,save


def test_generate_export_reproducible_minimal_and_model_bound(corpus):
    paths,catalog,config,config_path,generation,_,_=corpus
    batch=generate(paths['output']/'catalog.json',config_path,generation)
    assert len(batch['candidates'])==6 and len(batch['reviewSelection'])==4
    assert {c['strategy'] for c in batch['candidates']}=={'uniform','neighborhood'}
    assert batch['metric']['audit']['negativeEdges']>0
    assert validate_generation(generation,paths['output']/'catalog.json')[0]==batch
    repeat=generation.with_name('generation-repeat')
    assert generate(paths['output']/'catalog.json',config_path,repeat)==batch
    for relative in ['batch.json','weights.npy']: assert (generation/relative).read_bytes()==(repeat/relative).read_bytes()
    out=generation.with_name('bundle');other=generation.with_name('bundle-repeat')
    index=export_bundle(paths['output']/'catalog.json',generation,out)
    assert export_bundle(paths['output']/'catalog.json',repeat,other)==index
    assert validate_bundle(out)==index
    assert index['schemaVersion']==3
    assert validate_bundle(out,source_catalog=paths['output']/'catalog.json')==index
    # Explanations enrich the bundle, never the immutable puzzle/scoring payload.
    weights=np.load(generation/'weights.npy',allow_pickle=False)
    candidates={candidate['candidateId']:candidate for candidate in batch['candidates']}
    for entry in index['puzzles']:
        puzzle=read_object(out/entry['path'])
        assert puzzle==make_puzzle(candidates[puzzle['provenance']['candidateId']],batch,catalog,weights,'local')
        assert (out/entry['explanationPath']).is_file()
    for file in out.rglob('*'):
        if file.is_file(): assert file.read_bytes()==(other/file.relative_to(out)).read_bytes()
    assert not list(out.rglob('*.npy')) and not list(out.rglob('*.csv'))
    assert 'dimensionColumns' not in (out/'provenance.json').read_text()
    assert 'evidence' not in (out/'provenance.json').read_text()
    with pytest.raises(ImportFailure,match='new directory'): generate(paths['output']/'catalog.json',config_path,generation)
    with pytest.raises(ImportFailure,match='new directory'): export_bundle(paths['output']/'catalog.json',generation,out)
    with pytest.raises(ImportFailure,match='public'): validate_bundle(out,'public')
    config['seed']+=1;write_json(config_path,config)
    changed=generate(paths['output']/'catalog.json',config_path,generation.with_name('changed-seed'))
    assert changed['batchId']!=batch['batchId']


def test_replacement_profiles_isolate_metric_generation_and_bundle(corpus):
    paths,catalog,config,config_path,generation,_,save=corpus
    first=generate(paths['output']/'catalog.json',config_path,generation)
    source=paths['output']
    from matchbox_data.embeddings import load_profile
    profile=load_profile(paths['profile_path'])
    # New file, dimensionality and signed values have their own immutable profile.
    with paths['embedding_path'].open('w',encoding='utf-8',newline='') as stream:
        writer=csv.writer(stream);writer.writerow(['id','x','y'])
        for i in range(16): writer.writerow([f'object-{i:02}',i-8,1+i/3])
    profile.update(profileId='replacement',profileVersion='v2',sourceVersion='replacement-v2',dimensions=2,dimensionColumns=['x','y'],expectedSha256=file_digest(paths['embedding_path']))
    write_json(paths['profile_path'],profile)
    paths['output']=source.with_name('replacement-catalog')
    replacement=import_catalog(**paths)
    second=generate(paths['output']/'catalog.json',config_path,generation.with_name('replacement-generation'))
    assert first['metric']['metricVersion']!=second['metric']['metricVersion']
    assert first['weightsSha256']!=second['weightsSha256'] and first['batchId']!=second['batchId']
    assert not ({c['candidateId'] for c in first['candidates']}&{c['candidateId'] for c in second['candidates']})
    with pytest.raises(ImportFailure,match='different source'): validate_generation(generation,paths['output']/'catalog.json')
    # Reusing the old expected checksum for a modified CSV is rejected by the importer tests too.
    assert catalog['embedding']['dimensions']==3 and replacement['embedding']['dimensions']==2


def test_twelve_card_exports_are_independently_verified(corpus):
    paths,_,config,config_path,generation,_,_=corpus
    config.update(boardSize=12,countPerStrategy=1,reviewCount=2);write_json(config_path,config)
    batch=generate(paths['output']/'catalog.json',config_path,generation)
    assert all(c['diagnostics']['matchingCount']==10395 for c in batch['candidates'])
    export_bundle(paths['output']/'catalog.json',generation,generation.with_name('bundle'))


@pytest.mark.parametrize('case',['weights','diagnostics','metric','source','selection','extra'])
def test_generation_tampering_fails(corpus,case):
    paths,_,_,config_path,generation,_,_=corpus
    batch=generate(paths['output']/'catalog.json',config_path,generation)
    if case=='weights': (generation/'weights.npy').write_bytes(b'corrupt')
    elif case=='diagnostics': batch['candidates'][0]['diagnostics']['optimalTotal']+=1
    elif case=='metric': batch['metric']['identity']['embedding']['sourceSha256']='0'*64
    elif case=='source': batch['sourceCatalogSha256']='0'*64
    elif case=='selection': batch['reviewSelection'][0]['candidateId']='0'*64
    else: (generation/'private.txt').write_text('unexpected')
    write_json(generation/'batch.json',batch)
    with pytest.raises((ImportFailure,OSError)): validate_generation(generation,paths['output']/'catalog.json')


@pytest.mark.parametrize('case',['missing-asset','extra','manifest','identity','puzzle','duplicate','path','unknown-rights'])
def test_export_tampering_fails(corpus,case):
    paths,_,_,config_path,generation,_,_=corpus
    generate(paths['output']/'catalog.json',config_path,generation)
    out=generation.with_name('bundle');index=export_bundle(paths['output']/'catalog.json',generation,out)
    if case=='missing-asset': next((out/'assets').iterdir()).unlink()
    elif case=='extra': (out/'vectors.npy').write_bytes(b'private raw data')
    elif case=='manifest':
        value=read_object(out/'manifest.json');value['files'].pop();write_json(out/'manifest.json',value)
    elif case=='identity': index['puzzles'][0]['revision']=2;write_json(out/'index.json',index)
    elif case=='duplicate': index['puzzles'].append(index['puzzles'][0]);write_json(out/'index.json',index)
    elif case=='path': index['puzzles'][0]['path']='../escape.json';write_json(out/'index.json',index)
    elif case=='unknown-rights':
        value=read_object(out/'provenance.json');value['credits'][0]['status']='unknown';write_json(out/'provenance.json',value)
    else:
        path=out/index['puzzles'][0]['path'];value=read_object(path);value['solution']['optimalTotal']+=1;write_json(path,value)
    with pytest.raises((ImportFailure,OSError)): validate_bundle(out)


def test_public_requires_independent_rights_owner_and_exact_allowlist(corpus):
    paths,_,_,config_path,generation,rights,_=corpus
    generate(paths['output']/'catalog.json',config_path,generation)
    with pytest.raises(ImportFailure,match='Owner'): export_bundle(paths['output']/'catalog.json',generation,generation.with_name('public'),'public')
    # New owner-approved catalog, preserving the original immutable local catalog.
    rights['ownerPublicReleaseApproved']=True;write_json(paths['rights_path'],rights)
    paths['output']=paths['output'].with_name('approved-catalog');import_catalog(**paths)
    generation=generation.with_name('approved-generation');batch=generate(paths['output']/'catalog.json',config_path,generation)
    with pytest.raises(ImportFailure,match='allowlist'): export_bundle(paths['output']/'catalog.json',generation,generation.with_name('public'),'public')
    selected=[e['candidateId'] for e in batch['reviewSelection']]
    used={cid for c in batch['candidates'] if c['candidateId'] in selected for cid in c['ids']}
    cat=read_object(paths['output']/'catalog.json')
    approval={'schemaVersion':1,'sourceCatalogSha256':batch['sourceCatalogSha256'],'batchId':batch['batchId'],'ownerApproved':True,'candidateIds':selected,'assetSha256s':sorted({a['sha256'] for a in cat['assets'] if a['conceptId'] in used})}
    approval_path=generation.with_name('approval.json');write_json(approval_path,approval)
    out=generation.with_name('public')
    export_bundle(paths['output']/'catalog.json',generation,out,'public',approval_path)
    validate_bundle(out,'public')
    approval['assetSha256s'].pop();write_json(approval_path,approval)
    with pytest.raises(ImportFailure,match='asset allowlist'): export_bundle(paths['output']/'catalog.json',generation,generation.with_name('bad-public'),'public',approval_path)


def test_generation_invalid_config_and_too_small_pool(inputs):
    paths,_,_,_,_=inputs;import_catalog(**paths)
    cfg={'schemaVersion':1,'seed':1,'countPerStrategy':1,'boardSize':8,'neighborhoodSize':8,'reviewCount':2}
    config_path=paths['output'].parent/'config.json';write_json(config_path,cfg)
    with pytest.raises(ImportFailure,match='Insufficient'): generate(paths['output']/'catalog.json',config_path,paths['output'].with_name('generation'))
    cfg['boardSize']=16;write_json(config_path,cfg)
    with pytest.raises(ImportFailure): generate(paths['output']/'catalog.json',config_path,paths['output'].with_name('generation'))


def test_python_generated_shared_signed_goldens_are_current():
    from golden_cases import make_goldens
    from matchbox_data.common import read_json
    assert make_goldens()==read_json(Path('tests/fixtures/signed-score-vectors-v2.json'))


def test_shared_minimal_bundle_is_valid():
    validate_bundle(Path('tests/fixtures/prepared-bundle-v2'))
    validate_bundle(Path('tests/fixtures/prepared-bundle-v3'))


@pytest.mark.parametrize('case',['missing','checksum','coverage','source'])
def test_explanation_bundle_corruption_fails(corpus,case):
    paths,_,_,config_path,generation,_,_=corpus
    generate(paths['output']/'catalog.json',config_path,generation)
    out=generation.with_name('bundle')
    index=export_bundle(paths['output']/'catalog.json',generation,out)
    path=out/index['puzzles'][0]['explanationPath']
    if case=='missing': path.unlink()
    else:
        value=read_object(path)
        if case=='checksum': value['pairs'][0]['dimensions'][0]['label']='Changed'
        elif case=='coverage': value['pairs'].pop()
        else: value['sourceCatalogSha256']='0'*64
        write_json(path,value)
    with pytest.raises((ImportFailure,OSError)):
        validate_bundle(out)


def test_source_validation_recomputes_even_consistently_rehashed_explanations(corpus):
    paths,_,_,config_path,generation,_,_=corpus
    catalog_path=paths['output']/'catalog.json'
    generate(catalog_path,config_path,generation)
    out=generation.with_name('bundle')
    index=export_bundle(catalog_path,generation,out)
    entry=index['puzzles'][0]
    path=out/entry['explanationPath']
    explanation=read_object(path)
    explanation['pairs'][0]['dimensions'][0]['contribution']+=0.125
    write_json(path,explanation)
    entry['explanationSha256']=file_digest(path)
    provenance=read_object(out/'provenance.json')
    provenance['explanationHashes'][0]['sha256']=entry['explanationSha256']
    write_json(out/'provenance.json',provenance)
    index['bundleId']='bundle-'+digest(canonical_bytes(provenance))
    write_json(out/'index.json',index)
    catalog=read_object(out/'catalog.json');catalog['bundleId']=index['bundleId'];write_json(out/'catalog.json',catalog)
    manifest=read_object(out/'manifest.json');manifest['bundleId']=index['bundleId']
    for file in manifest['files']:
        file['sha256']=file_digest(out/file['path']);file['bytes']=(out/file['path']).stat().st_size
    write_json(out/'manifest.json',manifest)
    validate_bundle(out)
    with pytest.raises(ImportFailure,match='do not reproduce'):
        validate_bundle(out,source_catalog=catalog_path)


def test_staging_inherits_permissions_and_cleans_failed_outputs(tmp_path):
    import os
    from matchbox_data.common import staging_directory
    output=tmp_path/'published'
    with staging_directory(output,'.matchbox-test-') as staging:
        (staging/'assets').mkdir()
        (staging/'assets'/'sample.txt').write_text('fixture',encoding='utf-8')
    assert (output/'assets'/'sample.txt').read_text()=='fixture'
    if os.name=='nt':
        acl=subprocess.run(['icacls.exe',str(output)],capture_output=True,text=True,check=True).stdout
        assert '(I)' in acl
    assert not staging.exists()
    with pytest.raises(RuntimeError):
        with staging_directory(tmp_path/'failed-output','.matchbox-test-') as failed:
            raise RuntimeError('Build failed before publication')
    assert not failed.exists()


def test_cli_generation_export_validation_workflow(corpus):
    paths,_,config,config_path,generation,_,_=corpus
    config.update(countPerStrategy=1,reviewCount=2);write_json(config_path,config)
    catalog_path=paths['output']/'catalog.json'
    out=generation.with_name('cli-bundle')
    commands=[
        ['generate','--catalog',str(catalog_path),'--config',str(config_path),'--output',str(generation)],
        ['validate','--generation',str(generation),'--source-catalog',str(catalog_path)],
        ['export','--catalog',str(catalog_path),'--generation',str(generation),'--output',str(out)],
        ['validate','--bundle',str(out)],
    ]
    for command in commands:
        result=subprocess.run([sys.executable,'-m','matchbox_data',*command],capture_output=True,text=True)
        assert result.returncode==0,result.stderr
    result=subprocess.run([sys.executable,'-m','matchbox_data','validate','--generation',str(generation)],capture_output=True,text=True)
    assert result.returncode==2 and '--source-catalog' in result.stderr


def test_degenerate_generation_fails_without_publishing(corpus):
    paths,catalog,config,config_path,generation,_,_=corpus
    from matchbox_data.generation import build_batch
    metric,weights,raw=compute_metric(catalog,paths['output'])
    weights.fill(1);raw.fill(0.001)
    config.update(countPerStrategy=1,reviewCount=2)
    with pytest.raises(ImportFailure,match='Could not generate'):
        build_batch(catalog,file_digest(paths['output']/'catalog.json'),metric,weights,raw,config)
    assert not generation.exists()


def test_metric_configuration_is_explicit(corpus):
    paths,catalog,*_=corpus
    catalog['embedding']['metricConfig']['normalization']='l2'
    with pytest.raises(ImportFailure,match='Unsupported metric'):
        compute_metric(catalog,paths['output'])
