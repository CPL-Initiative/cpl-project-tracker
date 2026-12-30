"""The state of the pull request's checks on its head: what failed, what still runs."""
import collections, json, subprocess, sys
sha = sys.argv[1]
def api(path):
    return json.loads(subprocess.run(['gh', 'api', '-X', 'GET', 'repos/cpl-initiative/cpl-project-tracker/' + path, '-f', 'per_page=100'], capture_output=True, text=True, check=True).stdout)
runs = api('commits/%s/check-runs' % sha)['check_runs']
print(collections.Counter((r['conclusion'] or r['status']) for r in runs))
for r in runs:
    if r['conclusion'] not in ('success', 'skipped', 'neutral', None): print('NOT GREEN', r['name'], r['conclusion'], r['id'], r['html_url'])
print('still running:', sorted(r['name'] for r in runs if r['status'] != 'completed')[:20])
