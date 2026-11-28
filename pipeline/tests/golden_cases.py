"""Regenerate compact cross-language vectors from self-authored mathematical cases."""
from itertools import combinations
from pathlib import Path

from matchbox_data.common import canonical_bytes, digest, read_object, write_json
from matchbox_data.matching import enumerate_matchings, solve, score

ROOT=Path(__file__).resolve().parents[2]


def make_goldens():
    cases=[]
    for name,values in [('trap',[95,85,10,10,80,25]),('negative-optimum',[-5,-15,-90,-90,-20,-75]),('ties',[5,5,1,1,5,5]),('safe-boundary',[1000000000,999999999,-1000000000,-1000000000,999999999,1000000000])]:
        cases.append((name,['a','b','c','d'],dict(zip(combinations(['a','b','c','d'],2),values))))
    legacy=read_object(ROOT/'public/demo/standard-v1.json')
    ids=sorted(card['conceptId'] for card in legacy['cards'])
    cases.append(('signed-twelve',ids,{tuple(edge['pair']):edge['weight']-500 for edge in legacy['edges']}))
    result=[]
    for name,ids,weights in cases:
        optimum=solve(ids,weights)
        puzzle={'schemaVersion':2,'revision':1,'datasetVersion':'self-authored-goldens-v2','metricVersion':'dot-'+'1'*64,'generatorVersion':'candidate-v1','scoringVersion':'chance-adjusted-v1','kind':'practice','weightScale':1000,
                'provenance':{'kind':'embedding','rights':'owner-authorized-local','description':'Self-authored mathematical contract fixture; these are invented weights, not a real embedding.','sourceCatalogSha256':'0'*64,'candidateId':digest(name.encode())},
                'cards':[{'conceptId':cid,'label':cid.upper(),'imagePath':'assets/'+'0'*64+'.webp'} for cid in ids],
                'edges':[{'pair':list(pair),'weight':weight} for pair,weight in weights.items()],
                'edgeTotal':optimum['edgeTotal'],'solution':{key:optimum[key] for key in ('pairs','optimalTotal')}}
        puzzle['puzzleId']='puzzle-'+digest(canonical_bytes(puzzle))
        vectors=[{'pairs':[list(pair) for pair in pairs],**score(ids,weights,pairs,optimum['optimalTotal'])} for pairs in enumerate_matchings(ids)]
        samples=vectors if len(ids)==4 else [vectors[0],min(vectors,key=lambda vector:vector['total']),max(vectors,key=lambda vector:vector['total'])]
        result.append({'name':name,'puzzle':puzzle,'vectors':samples,'allMatchingCount':len(vectors),'allScoresSha256':digest(canonical_bytes([{key:vector[key] for key in ('total','scoreTenths','perfect')} for vector in vectors]))})
    return result


if __name__=='__main__':
    write_json(ROOT/'tests/fixtures/signed-score-vectors-v2.json',make_goldens())
