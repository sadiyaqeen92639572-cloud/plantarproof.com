import urllib.request
import json
import time

pmids = ["12851352", "25145882", "21888301", "16893475", "15118005", "23000713"]

for pmid in pmids:
    url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id={pmid}&retmode=json"
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read())
            result = data['result'].get(pmid, {})
            title = result.get('title', 'Unknown Title')
            print(f"{pmid}: {title}")
    except Exception as e:
        print(f"{pmid}: ERROR {e}")
    time.sleep(1)
