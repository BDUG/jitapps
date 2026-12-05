"""Explicit trackiX issue create, update, and import across external trackers.

Credentials are supplied per request and are never persisted by the server.
"""
import base64
import ipaddress
import json
import re
import urllib.error
import urllib.parse
import urllib.request


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


PROVIDERS = {
    'jira': '',
    'github': 'https://api.github.com',
    'gitlab': 'https://gitlab.com',
    'linear': 'https://api.linear.app',
    'youtrack': '',
    'plane': 'https://api.plane.so',
    'openproject': '',
    'redmine': '',
    'taiga': 'https://api.taiga.io',
}


def _url(data):
    provider = data.get('provider')
    if provider not in PROVIDERS:
        raise ValueError('Choose a supported tracker.')
    base = data.get('baseUrl') or PROVIDERS[provider]
    parsed = urllib.parse.urlsplit(base)
    if parsed.scheme not in {'https', 'http'} or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError('Use a tracker HTTPS base URL without credentials, query, or fragment.')
    if parsed.scheme != 'https' and parsed.hostname not in {'localhost', '127.0.0.1', '::1'}:
        raise ValueError('Tracker URLs must use HTTPS, except loopback instances.')
    return provider, base.rstrip('/')


def _field(data, key, label, limit=500):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError(f'{label} is required (maximum {limit} characters).')
    return value.strip()


def _request(url, headers, body=None, method=None):
    payload = json.dumps(body).encode() if body is not None else None
    request_headers = {**headers, 'Accept': headers.get('Accept', 'application/json')}
    if payload is not None:
        request_headers['Content-Type'] = 'application/json'
    request = urllib.request.Request(url, data=payload, headers=request_headers, method=method or ('POST' if payload is not None else 'GET'))
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=25) as response:
            raw = response.read(1000001)
            if len(raw) > 1000000:
                raise ValueError('Tracker response exceeded 1 MB.')
            return response.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        raise ValueError(f'Tracker rejected the request (HTTP {error.code}). Check credentials, project access, and required fields.') from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise ValueError('Could not reach the tracker. Check its URL and connection.') from None
    except json.JSONDecodeError:
        raise ValueError('Tracker returned an invalid response.') from None


def create_issue(data):
    if not isinstance(data, dict):
        raise ValueError('Invalid tracker request.')
    provider, base = _url(data)
    issue = data.get('issue')
    if not isinstance(issue, dict):
        raise ValueError('Select an issue to send.')
    title = issue.get('summary')
    description = issue.get('description', '')
    if not isinstance(title, str) or not title.strip() or len(title) > 240 or not isinstance(description, str) or len(description) > 8000:
        raise ValueError('Issue title or description is invalid.')
    token = _field(data, 'token', 'Access token', 4000)
    if any(ord(char) < 33 or ord(char) == 127 for char in token):
        raise ValueError('Access token must not contain whitespace or control characters.')
    target = '' if provider in {'youtrack', 'openproject', 'taiga'} else _field(data, 'target', 'Project or repository')
    headers = {}
    body = {}
    if provider == 'jira':
        version = str(data.get('jiraVersion') or '3')
        if version not in {'2', '3'}: raise ValueError('Jira REST version must be 2 or 3.')
        if not re.fullmatch(r'[A-Z][A-Z0-9_]{0,39}', target): raise ValueError('Use a Jira project key such as PROJ.')
        user = data.get('jiraUser', '')
        if user and (not isinstance(user, str) or len(user) > 320 or any(ord(char) < 33 or ord(char) == 127 for char in user)):
            raise ValueError('Jira email/user is invalid.')
        url = base + '/rest/api/' + version + '/issue'
        if version == '3' and not user: raise ValueError('Jira Cloud API v3 requires the account email used with the API token.')
        headers = {'Authorization': ('Basic ' + base64.b64encode((user + ':' + token).encode()).decode()) if user else ('Bearer ' + token)}
        description_field = {'type': 'doc', 'version': 1, 'content': [{'type': 'paragraph', 'content': [{'type': 'text', 'text': description[:8000]}]}]} if version == '3' and description else (None if version == '3' else description)
        body = {'fields': {'project': {'key': target}, 'summary': title.strip(), 'issuetype': {'name': data.get('issueType') or 'Task'}}}
        if description_field is not None: body['fields']['description'] = description_field
    elif provider == 'github':
        if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', target): raise ValueError('Use owner/repository for GitHub.')
        if any(part in {'.', '..'} for part in target.split('/')): raise ValueError('Use valid GitHub owner/repository names.')
        url = base + '/repos/' + target + '/issues'
        headers = {'Authorization': 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'trackiX'}
        body = {'title': title.strip(), 'body': description}
    elif provider == 'gitlab':
        url = base + '/api/v4/projects/' + urllib.parse.quote(target, safe='') + '/issues'
        headers = {'PRIVATE-TOKEN': token}
        body = {'title': title.strip(), 'description': description}
    elif provider == 'linear':
        url = base + '/graphql'
        headers = {'Authorization': token}
        body = {'query': 'mutation IssueCreate($input: IssueCreateInput!) { issueCreate(input: $input) { success issue { id identifier url } } }', 'variables': {'input': {'teamId': target, 'title': title.strip(), 'description': description}}}
    elif provider == 'youtrack':
        project_id = _field(data, 'projectId', 'YouTrack project ID')
        url = base + '/api/issues?fields=id,idReadable,url'
        headers = {'Authorization': 'Bearer ' + token}
        body = {'project': {'id': project_id}, 'summary': title.strip(), 'description': description}
    elif provider == 'plane':
        workspace = _field(data, 'workspace', 'Plane workspace slug')
        url = base + '/api/v1/workspaces/' + urllib.parse.quote(workspace, safe='') + '/projects/' + urllib.parse.quote(target, safe='') + '/work-items/'
        headers = {'X-API-Key': token}
        body = {'name': title.strip(), 'description': description, 'priority': 'medium'}
    elif provider == 'openproject':
        project_id = _field(data, 'projectId', 'OpenProject project ID')
        url = base + '/api/v3/work_packages'
        headers = {'Authorization': 'Basic ' + base64.b64encode(('apikey:' + token).encode()).decode(), 'Accept': 'application/hal+json'}
        body = {'subject': title.strip(), 'description': {'raw': description}, '_links': {'project': {'href': '/api/v3/projects/' + urllib.parse.quote(project_id, safe='')}}}
    elif provider == 'redmine':
        url = base + '/issues.json'
        headers = {'X-Redmine-API-Key': token}
        body = {'issue': {'project_id': target, 'subject': title.strip(), 'description': description}}
    else:  # Taiga
        project_id = _field(data, 'projectId', 'Taiga project ID')
        url = base + '/api/v1/issues'
        headers = {'Authorization': 'Bearer ' + token}
        try: project_id = int(project_id)
        except ValueError: raise ValueError('Taiga project ID must be numeric.') from None
        body = {'project': project_id, 'subject': title.strip(), 'description': description}
    status, result = _request(url, headers, body)
    if not isinstance(result, dict):
        raise ValueError('Tracker returned an invalid issue record.')
    # Linear uses HTTP 200 for GraphQL errors; do not report those as success.
    if provider == 'linear':
        response_data = result.get('data') if isinstance(result.get('data'), dict) else {}
        mutation = response_data.get('issueCreate') if isinstance(response_data.get('issueCreate'), dict) else {}
        if result.get('errors') or not mutation.get('success'):
            raise ValueError('Linear did not create the issue. Check the team ID and token permissions.')
    remote_key = result.get('id') or result.get('number') or result.get('iid') or result.get('identifier')
    remote_id = result.get('id') or result.get('number') or result.get('iid') or result.get('identifier')
    remote_url = result.get('url') or result.get('html_url') or result.get('web_url')
    if provider == 'jira':
        remote_key = result.get('key')
        remote_id = result.get('id') or result.get('key')
        remote_url = base + '/browse/' + str(remote_key) if remote_key else None
    elif provider == 'linear':
        remote = result.get('data', {}).get('issueCreate', {}).get('issue', {})
        remote_key, remote_id, remote_url = remote.get('id'), remote.get('identifier') or remote.get('id'), remote.get('url')
    elif provider == 'youtrack':
        remote_key, remote_id = result.get('id'), result.get('idReadable') or result.get('id')
    elif provider == 'github':
        remote_key = remote_id = result.get('number') or result.get('id')
    elif provider == 'gitlab':
        remote_key = remote_id = result.get('iid') or result.get('id')
    elif provider == 'taiga':
        remote_key, remote_id = result.get('id'), result.get('ref') or result.get('id')
    elif provider == 'openproject':
        remote_id = result.get('id')
        remote_url = result.get('_links', {}).get('self', {}).get('href')
        if remote_url and remote_url.startswith('/'):
            remote_url = base + remote_url
    elif provider == 'redmine':
        remote = result.get('issue', {})
        remote_id = remote.get('id')
        remote_key = remote_id
        remote_url = base + '/issues/' + str(remote_id) if remote_id else None
    if not remote_id or not remote_key:
        raise ValueError(f'Tracker returned HTTP {status} but no issue identifier.')
    remote_id = str(remote_id)
    remote_key = str(remote_key)
    if not re.fullmatch(r'[A-Za-z0-9._:-]{1,200}', remote_id) or not re.fullmatch(r'[A-Za-z0-9._:-]{1,200}', remote_key):
        raise ValueError('Tracker returned an invalid issue identifier.')
    safe_url = ''
    if isinstance(remote_url, str):
        parsed = urllib.parse.urlsplit(remote_url)
        if parsed.scheme == 'https' and parsed.hostname and not parsed.username and not parsed.password and not parsed.query and not parsed.fragment:
            safe_url = remote_url[:1000]
        elif parsed.scheme == 'http' and parsed.hostname in {'localhost', '127.0.0.1', '::1'} and not parsed.username and not parsed.password and not parsed.query and not parsed.fragment:
            safe_url = remote_url[:1000]
    return {'provider': provider, 'id': remote_id, 'remoteKey': remote_key, 'url': safe_url,
            'baseUrl': base, 'target': target, 'workspace': data.get('workspace', ''),
            'projectId': data.get('projectId', ''),
            **({'jiraVersion': version, 'jiraUser': user} if provider == 'jira' else {})}


def update_issue(data):
    if not isinstance(data, dict):
        raise ValueError('Invalid tracker request.')
    reference = data.get('reference')
    issue = data.get('issue')
    if not isinstance(reference, dict) or not isinstance(issue, dict):
        raise ValueError('Select a linked issue to update.')
    provider = reference.get('provider')
    if provider not in PROVIDERS:
        raise ValueError('Choose a supported tracker.')
    _, base = _url({'provider': provider, 'baseUrl': reference.get('baseUrl')})
    title = issue.get('summary')
    description = issue.get('description', '')
    if not isinstance(title, str) or not title.strip() or len(title) > 240 or not isinstance(description, str) or len(description) > 8000:
        raise ValueError('Issue title or description is invalid.')
    token = _field(data, 'token', 'Access token', 4000)
    if any(ord(char) < 33 or ord(char) == 127 for char in token):
        raise ValueError('Access token must not contain whitespace or control characters.')
    remote_key = str(reference.get('remoteKey') or reference.get('id') or '')
    if not re.fullmatch(r'[A-Za-z0-9._:-]{1,200}', remote_key):
        raise ValueError('Saved tracker issue reference is invalid.')
    target = str(reference.get('target') or '')
    headers = {}
    if provider == 'jira':
        version = str(reference.get('jiraVersion') or '3')
        if version not in {'2', '3'}: raise ValueError('Saved Jira REST version is invalid.')
        remote_key = str(reference.get('remoteKey') or reference.get('id') or '')
        if not re.fullmatch(r'[A-Z][A-Z0-9_]{0,39}-[1-9][0-9]*', remote_key): raise ValueError('Saved Jira issue key is invalid.')
        user = data.get('jiraUser', '')
        if user and (not isinstance(user, str) or len(user) > 320 or any(ord(char) < 33 or ord(char) == 127 for char in user)):
            raise ValueError('Jira email/user is invalid.')
        url = base + '/rest/api/' + version + '/issue/' + urllib.parse.quote(remote_key, safe='')
        if version == '3' and not user: raise ValueError('Jira Cloud API v3 requires the account email used with the API token.')
        headers = {'Authorization': ('Basic ' + base64.b64encode((user + ':' + token).encode()).decode()) if user else ('Bearer ' + token)}
        description_field = {'type': 'doc', 'version': 1, 'content': [{'type': 'paragraph', 'content': [{'type': 'text', 'text': description[:8000]}]}]} if version == '3' and description else (None if version == '3' else description)
        body = {'fields': {'summary': title.strip(), 'description': description_field}}
        method = 'PUT'
    elif provider == 'github':
        if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', target) or any(part in {'.', '..'} for part in target.split('/')):
            raise ValueError('Saved GitHub repository reference is invalid.')
        url = base + '/repos/' + target + '/issues/' + urllib.parse.quote(remote_key, safe='')
        headers = {'Authorization': 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'trackiX'}
        body = {'title': title.strip(), 'body': description}
        method = 'PATCH'
    elif provider == 'gitlab':
        url = base + '/api/v4/projects/' + urllib.parse.quote(target, safe='') + '/issues/' + urllib.parse.quote(remote_key, safe='')
        headers = {'PRIVATE-TOKEN': token}
        body, method = {'title': title.strip(), 'description': description}, 'PUT'
    elif provider == 'linear':
        url = base + '/graphql'
        headers = {'Authorization': token}
        body = {'query': 'mutation IssueUpdate($id: String!, $input: IssueUpdateInput!) { issueUpdate(id: $id, input: $input) { success issue { id identifier url } } }', 'variables': {'id': remote_key, 'input': {'title': title.strip(), 'description': description}}}
        method = 'POST'
    elif provider == 'youtrack':
        url = base + '/api/issues/' + urllib.parse.quote(remote_key, safe='') + '?fields=id,idReadable,url'
        headers = {'Authorization': 'Bearer ' + token}
        body, method = {'summary': title.strip(), 'description': description}, 'POST'
    elif provider == 'plane':
        workspace, project = str(reference.get('workspace') or ''), target
        if not workspace or not project: raise ValueError('Saved Plane destination is incomplete.')
        url = base + '/api/v1/workspaces/' + urllib.parse.quote(workspace, safe='') + '/projects/' + urllib.parse.quote(project, safe='') + '/work-items/' + urllib.parse.quote(remote_key, safe='') + '/'
        headers = {'X-API-Key': token}
        body, method = {'name': title.strip(), 'description': description}, 'PATCH'
    elif provider == 'openproject':
        url = base + '/api/v3/work_packages/' + urllib.parse.quote(remote_key, safe='')
        headers = {'Authorization': 'Basic ' + base64.b64encode(('apikey:' + token).encode()).decode(), 'Accept': 'application/hal+json'}
        current_status, current = _request(url, headers)
        if not isinstance(current, dict) or not isinstance(current.get('lockVersion'), int):
            raise ValueError(f'OpenProject returned HTTP {current_status} without a lock version.')
        body, method = {'lockVersion': current['lockVersion'], 'subject': title.strip(), 'description': {'raw': description}}, 'PATCH'
    elif provider == 'redmine':
        url = base + '/issues/' + urllib.parse.quote(remote_key, safe='') + '.json'
        headers = {'X-Redmine-API-Key': token}
        body, method = {'issue': {'subject': title.strip(), 'description': description}}, 'PUT'
    else:
        url = base + '/api/v1/issues/' + urllib.parse.quote(remote_key, safe='')
        headers = {'Authorization': 'Bearer ' + token}
        current_status, current = _request(url, headers)
        if not isinstance(current, dict) or not isinstance(current.get('version'), int):
            raise ValueError(f'Taiga returned HTTP {current_status} without an issue version.')
        body, method = {'version': current['version'], 'subject': title.strip(), 'description': description}, 'PATCH'
    status, result = _request(url, headers, body, method)
    if provider == 'linear':
        response_data = result.get('data') if isinstance(result, dict) and isinstance(result.get('data'), dict) else {}
        mutation = response_data.get('issueUpdate') if isinstance(response_data.get('issueUpdate'), dict) else {}
        if not isinstance(result, dict) or result.get('errors') or not mutation.get('success'):
            raise ValueError('Linear did not update the issue. Check the saved issue reference and token permissions.')
        remote = mutation.get('issue') or {}
        return {'provider': provider, 'id': remote.get('identifier') or reference.get('id'), 'url': remote.get('url') or reference.get('url')}
    return {'provider': provider, 'id': reference.get('id'), 'url': reference.get('url', '')}


def _canonical_status(value):
    name = str(value or '').strip().lower()
    if any(word in name for word in ('done', 'closed', 'resolved', 'complete', 'finished')):
        return 'done'
    if any(word in name for word in ('review', 'qa', 'testing')):
        return 'in_review'
    if any(word in name for word in ('progress', 'started', 'active', 'doing')):
        return 'in_progress'
    if any(word in name for word in ('todo', 'to do', 'open', 'new', 'ready', 'backlog')):
        return 'todo' if 'backlog' not in name else 'backlog'
    return 'backlog'


def _canonical_priority(value):
    name = str(value or '').strip().lower()
    if any(word in name for word in ('urgent', 'critical', 'blocker', 'highest')): return 'highest'
    if name in {'high', 'major'}: return 'high'
    if name in {'low', 'minor'}: return 'low'
    if name in {'lowest', 'trivial'}: return 'lowest'
    return 'medium'


def _canonical_type(value):
    name = str(value or '').strip().lower()
    if 'bug' in name or 'defect' in name: return 'bug'
    if 'epic' in name: return 'epic'
    if any(word in name for word in ('story', 'feature', 'user story')): return 'story'
    return 'task'


def list_issues(data):
    if not isinstance(data, dict):
        raise ValueError('Invalid tracker request.')
    provider, base = _url(data)
    token = _field(data, 'token', 'Access token', 4000)
    if any(ord(char) < 33 or ord(char) == 127 for char in token):
        raise ValueError('Access token must not contain whitespace or control characters.')
    target = '' if provider in {'youtrack', 'openproject', 'taiga'} else _field(data, 'target', 'Project or repository')
    headers = {}
    if provider == 'jira':
        version = str(data.get('jiraVersion') or '3')
        if version not in {'2', '3'}: raise ValueError('Jira REST version must be 2 or 3.')
        if not re.fullmatch(r'[A-Z][A-Z0-9_]{0,39}', target): raise ValueError('Use a Jira project key such as PROJ.')
        user = data.get('jiraUser', '')
        if user and (not isinstance(user, str) or len(user) > 320 or any(ord(char) < 33 or ord(char) == 127 for char in user)):
            raise ValueError('Jira email/user is invalid.')
        if version == '3' and not user: raise ValueError('Jira Cloud API v3 requires the account email used with the API token.')
        headers = {'Authorization': ('Basic ' + base64.b64encode((user + ':' + token).encode()).decode()) if user else ('Bearer ' + token)}
        if version == '3':
            url = base + '/rest/api/3/search/jql'
            query = 'project = "' + target + '" ORDER BY created DESC'
            _, response = _request(url, headers, {'jql': query, 'maxResults': 100, 'fields': ['summary', 'description', 'status', 'priority', 'issuetype', 'assignee', 'labels']}, 'POST')
        else:
            url = base + '/rest/api/2/search'
            query = 'project = "' + target + '" ORDER BY created DESC'
            _, response = _request(url, headers, {'jql': query, 'maxResults': 100, 'fields': ['summary', 'description', 'status', 'priority', 'issuetype', 'assignee', 'labels']}, 'POST')
        values = response.get('issues') if isinstance(response, dict) else None
    elif provider == 'github':
        if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', target) or any(part in {'.', '..'} for part in target.split('/')):
            raise ValueError('Use owner/repository for GitHub.')
        url = base + '/repos/' + target + '/issues?state=all&per_page=100'
        headers = {'Authorization': 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'trackiX'}
    elif provider == 'gitlab':
        url = base + '/api/v4/projects/' + urllib.parse.quote(target, safe='') + '/issues?state=all&per_page=100'
        headers = {'PRIVATE-TOKEN': token}
    elif provider == 'linear':
        url = base + '/graphql'
        headers = {'Authorization': token}
        query = 'query Issues($teamId: String!) { team(id: $teamId) { issues(first: 100) { nodes { id identifier url title description priority state { name } labels { nodes { name } } assignee { name } } } } }'
        _, response = _request(url, headers, {'query': query, 'variables': {'teamId': target}}, 'POST')
        if not isinstance(response, dict) or response.get('errors'):
            raise ValueError('Linear could not list issues for this team. Check the team ID and read permission.')
        team = (response.get('data') or {}).get('team') or {}
        values = (team.get('issues') or {}).get('nodes') or []
    elif provider == 'youtrack':
        project_id = _field(data, 'projectId', 'YouTrack project ID')
        fields = 'id,idReadable,summary,description,url,customFields(name,value(name)),tags(name)'
        url = base + '/api/admin/projects/' + urllib.parse.quote(project_id, safe='') + '/issues?' + urllib.parse.urlencode({'fields': fields, '$top': '100'})
        headers = {'Authorization': 'Bearer ' + token}
    elif provider == 'plane':
        workspace = _field(data, 'workspace', 'Plane workspace slug')
        url = base + '/api/v1/workspaces/' + urllib.parse.quote(workspace, safe='') + '/projects/' + urllib.parse.quote(target, safe='') + '/work-items/?per_page=100'
        headers = {'X-API-Key': token}
    elif provider == 'openproject':
        project_id = _field(data, 'projectId', 'OpenProject project ID')
        url = base + '/api/v3/projects/' + urllib.parse.quote(project_id, safe='') + '/work_packages?limit=100'
        headers = {'Authorization': 'Basic ' + base64.b64encode(('apikey:' + token).encode()).decode(), 'Accept': 'application/hal+json'}
    elif provider == 'redmine':
        url = base + '/issues.json?' + urllib.parse.urlencode({'project_id': target, 'status_id': '*', 'limit': '100'})
        headers = {'X-Redmine-API-Key': token}
    else:
        project_id = _field(data, 'projectId', 'Taiga project ID')
        try: project_id = int(project_id)
        except ValueError: raise ValueError('Taiga project ID must be numeric.') from None
        url = base + '/api/v1/issues?' + urllib.parse.urlencode({'project': project_id, 'page_size': '100'})
        headers = {'Authorization': 'Bearer ' + token}

    if provider != 'linear' and provider != 'jira':
        _, response = _request(url, headers)
        if provider == 'openproject': values = (response.get('_embedded') or {}).get('elements') if isinstance(response, dict) else None
        elif provider == 'redmine': values = response.get('issues') if isinstance(response, dict) else None
        elif provider == 'plane': values = response.get('results') if isinstance(response, dict) else None
        elif provider == 'taiga': values = response.get('results', response) if isinstance(response, dict) else response
        else: values = response
    if not isinstance(values, list):
        raise ValueError('Tracker returned an invalid issue list.')
    values = values[:100]
    normalized = []
    for item in values:
        if not isinstance(item, dict): continue
        if provider == 'jira':
            fields = item.get('fields') or {}
            remote_key, remote_id, title, description = item.get('key'), item.get('key'), fields.get('summary'), fields.get('description')
            if isinstance(description, dict):
                def flatten(adf):
                    if not isinstance(adf, dict): return ''
                    if adf.get('type') == 'text': return str(adf.get('text') or '')
                    parts = [flatten(child) for child in adf.get('content', []) if isinstance(child, dict)]
                    text = ''.join(parts)
                    return text + ('\n' if adf.get('type') in {'paragraph', 'heading'} else '')
                description = flatten(description)
            remote_url = base + '/browse/' + str(remote_key or '')
            status = (fields.get('status') or {}).get('name')
            priority = (fields.get('priority') or {}).get('name')
            type_name = (fields.get('issuetype') or {}).get('name')
            assignee = (fields.get('assignee') or {}).get('displayName', '')
            labels = fields.get('labels') or []
        elif provider == 'github':
            if item.get('pull_request'): continue
            remote_key, remote_id, title, description = item.get('number'), item.get('number'), item.get('title'), item.get('body')
            remote_url, status = item.get('html_url'), item.get('state')
            priority, type_name, assignee = '', '', (item.get('assignee') or {}).get('login', '')
            labels = [v.get('name', '') for v in item.get('labels', []) if isinstance(v, dict)]
        elif provider == 'gitlab':
            remote_key, remote_id, title, description = item.get('iid'), item.get('iid'), item.get('title'), item.get('description')
            remote_url, status = item.get('web_url'), item.get('state')
            priority, type_name, assignee = item.get('weight') or '', '', (item.get('assignee') or {}).get('name', '')
            labels = item.get('labels') or []
        elif provider == 'linear':
            remote_key, remote_id, title, description = item.get('id'), item.get('identifier'), item.get('title'), item.get('description')
            remote_url, status, priority = item.get('url'), (item.get('state') or {}).get('name'), item.get('priority')
            type_name, assignee = '', (item.get('assignee') or {}).get('name', '')
            labels = [v.get('name', '') for v in ((item.get('labels') or {}).get('nodes') or []) if isinstance(v, dict)]
        elif provider == 'youtrack':
            custom = {str(v.get('name', '')).lower(): v.get('value') for v in item.get('customFields', []) if isinstance(v, dict)}
            remote_key, remote_id, title, description = item.get('id'), item.get('idReadable'), item.get('summary'), item.get('description')
            remote_url, status = item.get('url'), ((custom.get('state') or {}).get('name') if isinstance(custom.get('state'), dict) else custom.get('state'))
            priority = ((custom.get('priority') or {}).get('name') if isinstance(custom.get('priority'), dict) else custom.get('priority'))
            type_name = ((custom.get('type') or {}).get('name') if isinstance(custom.get('type'), dict) else custom.get('type'))
            assignee, labels = '', [v.get('name', '') for v in item.get('tags', []) if isinstance(v, dict)]
        elif provider == 'plane':
            remote_key, remote_id, title, description = item.get('id'), item.get('sequence_id') or item.get('id'), item.get('name'), item.get('description') or item.get('description_stripped')
            remote_url, status, priority = item.get('url'), (item.get('state') or {}).get('name') if isinstance(item.get('state'), dict) else item.get('state'), item.get('priority')
            type_name, assignee = (item.get('type') or {}).get('name', '') if isinstance(item.get('type'), dict) else '', ''
            labels = [v.get('name', '') for v in item.get('labels', []) if isinstance(v, dict)]
        elif provider == 'openproject':
            links = item.get('_links') or {}
            remote_key, remote_id, title = item.get('id'), item.get('id'), item.get('subject')
            description_obj = item.get('description') or {}
            description = description_obj.get('raw', '') if isinstance(description_obj, dict) else description_obj
            remote_url = (links.get('self') or {}).get('href', '')
            if remote_url.startswith('/'): remote_url = base + remote_url
            status, priority = (links.get('status') or {}).get('title'), (links.get('priority') or {}).get('title')
            type_name, assignee = (links.get('type') or {}).get('title'), (links.get('assignee') or {}).get('title')
            labels = [v.get('title', '') for v in links.get('labels', []) if isinstance(v, dict)]
        elif provider == 'redmine':
            remote_key = remote_id = item.get('id')
            title, description = item.get('subject'), item.get('description')
            remote_url, status = base + '/issues/' + str(remote_id), (item.get('status') or {}).get('name')
            priority, type_name = (item.get('priority') or {}).get('name'), (item.get('tracker') or {}).get('name')
            assignee, labels = (item.get('assigned_to') or {}).get('name', ''), item.get('tags') or []
        else:
            remote_key, remote_id = item.get('id'), item.get('ref') or item.get('id')
            title, description = item.get('subject'), item.get('description')
            remote_url, status = item.get('url', ''), (item.get('status_extra_info') or {}).get('name')
            priority, type_name = (item.get('priority_extra_info') or {}).get('name'), (item.get('type_extra_info') or {}).get('name')
            assignee, labels = (item.get('assigned_to_extra_info') or {}).get('full_name', ''), item.get('tags') or []
        if remote_key is None or not isinstance(title, str) or not title.strip(): continue
        remote_key, remote_id = str(remote_key), str(remote_id or remote_key)
        if not re.fullmatch(r'[A-Za-z0-9._:-]{1,200}', remote_key) or not re.fullmatch(r'[A-Za-z0-9._:-]{1,200}', remote_id): continue
        safe_url = ''
        if isinstance(remote_url, str):
            parsed = urllib.parse.urlsplit(remote_url)
            if parsed.scheme == 'https' and parsed.hostname and not parsed.username and not parsed.password and not parsed.query and not parsed.fragment:
                safe_url = remote_url[:1000]
            elif parsed.scheme == 'http' and parsed.hostname in {'localhost', '127.0.0.1', '::1'} and not parsed.username and not parsed.password and not parsed.query and not parsed.fragment:
                safe_url = remote_url[:1000]
        normalized.append({
            'provider': provider, 'remoteKey': remote_key, 'id': remote_id,
            'url': safe_url,
            'baseUrl': base, 'target': target, 'workspace': data.get('workspace', ''),
            'projectId': data.get('projectId', ''), 'summary': title.strip()[:240],
            **({'jiraVersion': version, 'jiraUser': user} if provider == 'jira' else {}),
            'description': (description or '')[:8000] if isinstance(description, str) else '',
            'status': _canonical_status(status), 'priority': _canonical_priority(priority),
            'type': _canonical_type(type_name), 'assignee': str(assignee or '')[:120],
            'labels': [str(v)[:40] for v in labels[:20] if isinstance(v, str) and v.strip()],
        })
    return {'provider': provider, 'issues': normalized}


def handle(handler):
    try:
        peer = ipaddress.ip_address(handler.client_address[0])
        peer_is_loopback = peer.is_loopback or (peer.ipv4_mapped is not None and peer.ipv4_mapped.is_loopback)
    except ValueError:
        peer_is_loopback = False
    if not peer_is_loopback or not handler.local_admin() or handler.headers.get('X-Architex-Request') != '1':
        handler.send_json(403, {'error': 'Tracker integration requires the same localhost suite origin.'})
        return
    if handler.headers.get_content_type() != 'application/json':
        handler.send_json(415, {'error': 'Use application/json.'})
        return
    try:
        size = int(handler.headers.get('Content-Length', '0'))
        if not 0 < size <= 20000:
            raise ValueError('Tracker request must be between 1 byte and 20 KB.')
        data = json.loads(handler.rfile.read(size))
        if not isinstance(data, dict):
            raise ValueError('Invalid tracker request.')
        if data.get('action') == 'update': result = update_issue(data)
        elif data.get('action') == 'list': result = list_issues(data)
        else: result = create_issue(data)
        handler.send_json(200, result)
    except (ValueError, TypeError, KeyError, UnicodeError, json.JSONDecodeError) as error:
        handler.send_json(400, {'error': str(error)[:300]})
