import urllib.request
import json
import urllib.parse
import time

queries = [
    "Diagnosis and treatment of plantar fasciitis Goff Crawford 2011",
    "Effectiveness of low-Dye taping for the short-term treatment of plantar heel pain Radford 2006",
    "Risk factors for plantar fasciitis Riddle",
    "Diagnostic imaging for chronic plantar heel pain McMillan"
]

for q in queries:
    url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={urllib.parse.quote(q)}&retmode=json"
    req = urllib.request.Request(url)
    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read())
            pmids = data['esearchresult'].get('idlist', [])
            if pmids:
                print(f"Query '{q}': found PMID {pmids[0]}")
            else:
                print(f"Query '{q}': NO RESULTS")
    except Exception as e:
        print(f"Query '{q}': ERROR {e}")
    time.sleep(1)
