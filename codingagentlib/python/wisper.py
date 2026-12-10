"""Wisper v1 portable conversation archive validation and session projection."""
from __future__ import annotations

import base64
import json
import re
from urllib.parse import urlsplit

FORMAT = 'wisper-conversation/v1'
LEGACY_FORMAT = 'suite-conversation/v1'
_MAX_SAFE_INTEGER = 9007199254740991
_MIME = re.compile(r'^[A-Za-z0-9.+-]+/[A-Za-z0-9.+-]+$')
_DATA_URL = re.compile(r'^data:([A-Za-z0-9.+-]+/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$')
_DIGEST = re.compile(r'^[a-fA-F0-9]{64}$')
_TIMESTAMP = re.compile(r'^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$')


def _record(value):
    return isinstance(value, dict)


def _string(value):
    return isinstance(value, str) and bool(value)


def _unique(values, label):
    seen = set()
    for value in values:
        if value in seen:
            raise ValueError(f'Duplicate {label} ID: {value}')
        seen.add(value)
    return seen


def _kind(mime):
    return 'image' if mime.startswith('image/') else 'audio' if mime.startswith('audio/') else 'video' if mime.startswith('video/') else 'file'


def _timestamp(value):
    match = _TIMESTAMP.fullmatch(value) if isinstance(value, str) else None
    if not match:
        return False
    year, month, day, hour, minute, second = map(int, match.groups()[:6])
    zone = match.group(7)
    leap = year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)
    days = (31, 29 if leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
    if year == 0 or not 1 <= month <= 12 or not 1 <= day <= days[month - 1] or hour > 23 or minute > 59 or second > 59:
        return False
    return zone == 'Z' or (int(zone[1:3]) <= 23 and int(zone[4:6]) <= 59)


def _only(value, allowed, label):
    unknown = set(value) - set(allowed)
    if unknown:
        raise ValueError(f'Unknown Wisper {label} field: {sorted(unknown)[0]}')


def _completion_data(value):
    data = {}
    if value.get('outcome') in ('complete', 'partial', 'blocked'):
        data['outcome'] = value['outcome']
    if _string(value.get('summary')):
        data['summary'] = value['summary']
    if isinstance(value.get('verification'), list):
        data['verification'] = [item for item in value['verification'] if isinstance(item, str)]
    for key in ('evidence', 'acceptance'):
        if _record(value.get(key)):
            data[key] = value[key]
    return data


def _attach_interaction(message, kind, data):
    if not data:
        return
    interactions = message.setdefault('interactions', [])
    identity = f"{message['id']}-{kind.replace('.', '-').replace('/', '-')}"
    for entry in interactions:
        if entry.get('type') == kind:
            entry['data'].update(data)
            return
    interactions.append({'id': identity, 'type': kind, 'data': data})


def _validate_media(item):
    if not _record(item) or not _string(item.get('id')) or not _string(item.get('name')) or not _string(item.get('mimeType')) or item.get('kind') not in ('image', 'audio', 'video', 'file'):
        raise ValueError('Invalid Wisper attachment')
    _only(item, ('id', 'name', 'kind', 'mimeType', 'bytes', 'dataUrl', 'url', 'sha256', 'extensions'), 'attachment')
    mime = item['mimeType']
    if not _MIME.fullmatch(mime) or _kind(mime) != item['kind']:
        raise ValueError('Invalid Wisper attachment MIME type')
    has_data, has_url = isinstance(item.get('dataUrl'), str), isinstance(item.get('url'), str)
    if has_data == has_url:
        raise ValueError('Wisper attachment must have exactly one dataUrl or url')
    if has_data:
        match = _DATA_URL.fullmatch(item['dataUrl'])
        if not match or match.group(1) != mime:
            raise ValueError('Invalid Wisper data URL')
        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except (ValueError, base64.binascii.Error):
            raise ValueError('Invalid Wisper base64') from None
        encoded = match.group(2)
        if encoded:
            alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
            padding = len(encoded) - len(encoded.rstrip('='))
            last = alphabet.index(encoded[-padding - 1])
            if padding == 1 and last % 4 or padding == 2 and last % 16:
                raise ValueError('Invalid Wisper base64 padding')
        if len(raw) != len(match.group(2)) * 3 // 4 - (2 if match.group(2).endswith('==') else 1 if match.group(2).endswith('=') else 0):
            raise ValueError('Invalid Wisper base64 padding')
        if 'bytes' in item and (type(item['bytes']) is not int or item['bytes'] != len(raw)):
            raise ValueError('Wisper attachment byte count does not match data')
    if has_url:
        try:
            url = urlsplit(item['url'])
            _port = url.port
        except ValueError:
            raise ValueError('Wisper remote attachments require credential-free HTTPS URLs') from None
        if any(char.isspace() or ord(char) < 0x20 or ord(char) == 0x7f or char == '\\' for char in item['url']) or url.scheme != 'https' or not url.hostname or url.username is not None or url.password is not None:
            raise ValueError('Wisper remote attachments require credential-free HTTPS URLs')
    if 'bytes' in item and (type(item['bytes']) is not int or item['bytes'] < 0 or item['bytes'] > _MAX_SAFE_INTEGER):
        raise ValueError('Invalid Wisper attachment byte count')
    if 'sha256' in item and (not isinstance(item['sha256'], str) or not _DIGEST.fullmatch(item['sha256'])):
        raise ValueError('Invalid Wisper attachment digest')
    if 'extensions' in item and not _record(item['extensions']):
        raise ValueError('Invalid Wisper attachment extensions')


def validate(document):
    if not _record(document) or document.get('format') != FORMAT or not _string(document.get('conversationId')) or not _string(document.get('app')) or len(document['app']) > 100 or not isinstance(document.get('messages'), list):
        raise ValueError('Invalid Wisper conversation envelope')
    _only(document, ('format', 'conversationId', 'app', 'createdAt', 'exportedAt', 'parentConversationId', 'participants', 'messages', 'attachments', 'interactions', 'agentEvents', 'extensions'), 'document')
    for key in ('attachments', 'interactions', 'agentEvents', 'participants'):
        if key in document and not isinstance(document[key], list):
            raise ValueError(f'Wisper {key} must be an array')
    for key in ('createdAt', 'exportedAt'):
        if key in document and not _timestamp(document[key]):
            raise ValueError('Invalid Wisper timestamp')
    if 'parentConversationId' in document and not _string(document['parentConversationId']):
        raise ValueError('Invalid Wisper parent conversation ID')
    if 'extensions' in document and not _record(document['extensions']):
        raise ValueError('Wisper extensions must be an object')
    participant_ids = _unique([item.get('id') if _record(item) else None for item in document.get('participants', [])], 'participant')
    for item in document.get('participants', []):
        if not _record(item) or not _string(item.get('id')) or not _string(item.get('kind')):
            raise ValueError('Invalid Wisper participant')
        _only(item, ('id', 'kind', 'label', 'provider', 'extensions'), 'participant')
        if any(key in item and not isinstance(item[key], str) for key in ('label', 'provider')) or 'extensions' in item and not _record(item['extensions']):
            raise ValueError('Invalid Wisper participant')
    attachments = document.get('attachments', [])
    attachment_ids = _unique([item.get('id') if _record(item) else None for item in attachments], 'attachment')
    for item in attachments:
        _validate_media(item)
    messages = document['messages']
    message_ids = _unique([item.get('id') if _record(item) else None for item in messages], 'message')
    previous = -1
    for message in messages:
        if not _record(message) or not _string(message.get('id')) or type(message.get('sequence')) is not int or message['sequence'] < 0 or message['sequence'] > _MAX_SAFE_INTEGER or message['sequence'] <= previous or message.get('role') not in ('user', 'assistant', 'system', 'tool') or not isinstance(message.get('content'), list) or not message['content']:
            raise ValueError('Invalid or out-of-order Wisper message')
        _only(message, ('id', 'turnId', 'sequence', 'role', 'createdAt', 'replyTo', 'status', 'content', 'extensions'), 'message')
        previous = message['sequence']
        if 'turnId' in message and not _string(message['turnId']):
            raise ValueError('Invalid Wisper turn ID')
        if 'createdAt' in message and not _timestamp(message['createdAt']):
            raise ValueError('Invalid Wisper message timestamp')
        if 'replyTo' in message and (not _string(message['replyTo']) or message['replyTo'] not in message_ids or message['replyTo'] == message['id']):
            raise ValueError('Wisper replyTo must reference another message')
        if 'status' in message and message['status'] not in ('complete', 'incomplete', 'failed', 'reference'):
            raise ValueError('Invalid Wisper message status')
        if 'extensions' in message and not _record(message['extensions']):
            raise ValueError('Invalid Wisper message extensions')
        for block in message['content']:
            if not _record(block) or not _string(block.get('type')):
                raise ValueError('Invalid Wisper content block')
            if block['type'] == 'text':
                _only(block, ('type', 'text'), 'text block')
                if not isinstance(block.get('text'), str):
                    raise ValueError('Wisper text blocks require text')
            elif block['type'] == 'attachment':
                _only(block, ('type', 'attachmentId'), 'attachment block')
                if not _string(block.get('attachmentId')) or block['attachmentId'] not in attachment_ids:
                    raise ValueError('Wisper content references a missing attachment')
            else:
                _only(block, ('type', 'data'), 'extension content block')
                if 'data' not in block:
                    raise ValueError('Unknown Wisper content blocks require inert data')
    interactions = document.get('interactions', [])
    _unique([item.get('id') if _record(item) else None for item in interactions], 'interaction')
    for item in interactions:
        if not _record(item) or not _string(item.get('id')) or item.get('messageId') not in message_ids or not _string(item.get('type')) or not _record(item.get('data')):
            raise ValueError('Invalid Wisper interaction')
        _only(item, ('id', 'messageId', 'type', 'createdAt', 'data', 'extensions'), 'interaction')
        if 'createdAt' in item and not _timestamp(item['createdAt']):
            raise ValueError('Invalid Wisper interaction timestamp')
        if 'extensions' in item and not _record(item['extensions']):
            raise ValueError('Invalid Wisper interaction extensions')
    events = document.get('agentEvents', [])
    event_ids = _unique([item.get('id') if _record(item) else None for item in events], 'event')
    event_sequences = {item.get('id'): item.get('sequence') for item in events if _record(item)}
    previous = -1
    for event in events:
        if not _record(event) or not _string(event.get('id')) or type(event.get('sequence')) is not int or event['sequence'] < 0 or event['sequence'] > _MAX_SAFE_INTEGER or event['sequence'] <= previous or not _string(event.get('type')) or not _record(event.get('payload')):
            raise ValueError('Invalid or out-of-order Wisper agent event')
        _only(event, ('id', 'sequence', 'type', 'occurredAt', 'turnId', 'parentEventId', 'payload', 'extensions'), 'agent event')
        previous = event['sequence']
        if 'occurredAt' in event and not _timestamp(event['occurredAt']):
            raise ValueError('Invalid Wisper event timestamp')
        if 'turnId' in event and not _string(event['turnId']):
            raise ValueError('Invalid Wisper event turn ID')
        if 'parentEventId' in event and (event['parentEventId'] not in event_ids or event['parentEventId'] == event['id'] or event_sequences[event['parentEventId']] >= event['sequence']):
            raise ValueError('Wisper parentEventId must reference an earlier event')
        if 'extensions' in event and not _record(event['extensions']):
            raise ValueError('Invalid Wisper event extensions')
    return document


def archive_from_messages(*, conversation_id, app, messages=(), created_at=None, exported_at=None, parent_conversation_id=None, participants=(), attachments=(), interactions=(), agent_events=(), extensions=None):
    import time
    rows, media_items, linked = [], list(attachments), list(interactions)
    media_ids = {item.get('id') for item in media_items if _record(item)}
    for index, source in enumerate(messages):
        if not _record(source) or source.get('role') not in ('user', 'assistant', 'system', 'tool') or not isinstance(source.get('text'), str):
            raise ValueError('Wisper transcript messages need a supported role and text')
        identity = source.get('id') if _string(source.get('id')) else f'message-{index + 1}'
        turn_id = source.get('turnId') if _string(source.get('turnId')) else f'turn-{index + 1}'
        preserved_content = isinstance(source.get('contentBlocks'), list)
        content = [dict(block) if _record(block) else block for block in source['contentBlocks']] if preserved_content else [{'type': 'text', 'text': source['text']}]
        for n, media in enumerate(source.get('media', []) if isinstance(source.get('media'), list) else []):
            if not _record(media) or not _string(media.get('mimeType')):
                raise ValueError('Invalid transcript media')
            attachment_id = media.get('id') if _string(media.get('id')) else f'{identity}-attachment-{n + 1}'
            item = {'id': attachment_id, 'name': media.get('name') if _string(media.get('name')) else f'attachment-{n + 1}', 'kind': media.get('kind') if media.get('kind') in ('image', 'audio', 'video', 'file') else _kind(media['mimeType']), 'mimeType': media['mimeType']}
            for key in ('bytes', 'sha256', 'dataUrl', 'url'):
                if key in media:
                    item[key] = media[key]
            if _record(media.get('extensions')):
                item['extensions'] = media['extensions']
            if attachment_id not in media_ids:
                media_items.append(item)
                media_ids.add(attachment_id)
            if not preserved_content:
                content.append({'type': 'attachment', 'attachmentId': attachment_id})
        row = {'id': identity, 'turnId': turn_id, 'sequence': source.get('sequence') if type(source.get('sequence')) is int and source['sequence'] >= 0 else index, 'role': source['role'], 'content': content}
        for key in ('createdAt', 'replyTo'):
            if _string(source.get(key)):
                row[key] = source[key]
        if source.get('status') in ('complete', 'incomplete', 'failed', 'reference'):
            row['status'] = source['status']
        if _record(source.get('extensions')):
            row['extensions'] = source['extensions']
        rows.append(row)
        source_interactions = source.get('interactions', []) if isinstance(source.get('interactions'), list) else []
        for n, entry in enumerate(source_interactions):
            if _record(entry) and _string(entry.get('type')) and _record(entry.get('data')):
                linked.append({'id': entry.get('id') if _string(entry.get('id')) else f'{identity}-interaction-{n + 1}', 'messageId': identity, 'type': entry['type'], 'data': entry['data'], **({'createdAt': entry['createdAt']} if _string(entry.get('createdAt')) else {}), **({'extensions': entry['extensions']} if _record(entry.get('extensions')) else {})})
        if _string(source.get('error')) and not any(_record(entry) and entry.get('type') == 'validation' for entry in source_interactions):
            linked.append({'id': f'{identity}-validation', 'messageId': identity, 'type': 'validation', 'data': {'status': 'rejected', 'message': source['error']}})
        if _string(source.get('proposalStatus')) and not any(_record(entry) and entry.get('type') == 'proposal' for entry in source_interactions):
            linked.append({'id': f'{identity}-proposal', 'messageId': identity, 'type': 'proposal', 'data': {'status': source['proposalStatus'], **({'summary': source['proposalSummary']} if _string(source.get('proposalSummary')) else {})}})
    document = {'format': FORMAT, 'conversationId': conversation_id if _string(conversation_id) else f'conversation-{int(time.time() * 1000):x}', 'app': app, 'messages': rows, 'attachments': media_items, 'interactions': linked, 'agentEvents': list(agent_events)}
    if created_at:
        document['createdAt'] = created_at
    if exported_at:
        document['exportedAt'] = exported_at
    if _string(parent_conversation_id):
        document['parentConversationId'] = parent_conversation_id
    if participants:
        document['participants'] = list(participants)
    if _record(extensions):
        document['extensions'] = extensions
    return validate(document)


def from_legacy(value, app):
    if not _record(value):
        raise ValueError('Choose a Wisper or suite conversation JSON archive')
    if value.get('format') == FORMAT:
        validate(value)
        if value['app'] != app:
            raise ValueError(f'Choose a conversation archive for {app}')
        return value
    if value.get('format') not in (None, LEGACY_FORMAT) or (value.get('app') or value.get('tool')) != app or not isinstance(value.get('messages'), list):
        raise ValueError(f'Choose a conversation JSON export for {app}')
    messages, active_turn, turn = [], None, 0
    for index, item in enumerate(value['messages']):
        if not _record(item) or item.get('role') not in ('user', 'assistant') or not isinstance(item.get('text'), str):
            raise ValueError('Conversation messages must have user/assistant roles and text')
        if item['role'] == 'user':
            turn += 1
            active_turn = f'legacy-turn-{turn}'
        row = {'id': f'legacy-message-{index + 1}', 'turnId': active_turn or f'legacy-turn-{turn + 1}', 'sequence': index, 'role': item['role'], 'text': item['text'], 'status': 'reference'}
        if isinstance(item.get('media'), list):
            row['media'] = item['media']
        if _string(item.get('error')):
            row['error'] = item['error']
        if _string(item.get('proposalStatus')):
            row['proposalStatus'] = item['proposalStatus']
        messages.append(row)
    return archive_from_messages(conversation_id=value.get('conversationId') if _string(value.get('conversationId')) else f'legacy-{int(__import__("time").time() * 1000):x}', app=app, messages=messages)


def to_transcript(document):
    validate(document)
    attachments = {item['id']: item for item in document.get('attachments', [])}
    interactions = {}
    for item in document.get('interactions', []):
        interactions.setdefault(item['messageId'], []).append({'id': item['id'], 'type': item['type'], 'data': item['data'], **({'createdAt': item['createdAt']} if 'createdAt' in item else {}), **({'extensions': item['extensions']} if 'extensions' in item else {})})
    result = []
    for message in document['messages']:
        text, media = '', []
        for block in message['content']:
            if block['type'] == 'text':
                text += block['text']
            elif block['type'] == 'attachment':
                item = attachments[block['attachmentId']]
                media.append(dict(item))
            else:
                data = block['data']
                text += data if isinstance(data, str) else json.dumps(data, ensure_ascii=False, separators=(',', ':'))
        row = {'id': message['id'], 'turnId': message.get('turnId'), 'sequence': message['sequence'], 'role': message['role'], 'text': text, 'contentBlocks': [dict(block) for block in message['content']]}
        if 'status' in message:
            row['status'] = message['status']
        for key in ('createdAt', 'replyTo', 'extensions'):
            if key in message:
                row[key] = message[key]
        if media:
            row['media'] = media
        if message['id'] in interactions:
            row['interactions'] = interactions[message['id']]
        for item in interactions.get(message['id'], []):
            if item['type'] == 'validation' and isinstance(item['data'].get('message'), str):
                row['error'] = item['data']['message']
            if item['type'] == 'proposal' and isinstance(item['data'].get('status'), str):
                row['proposalStatus'] = item['data']['status']
                if isinstance(item['data'].get('summary'), str):
                    row['proposalSummary'] = item['data']['summary']
        result.append(row)
    return result


def from_session(session, app=None):
    import time
    if not _record(session):
        raise ValueError('Expected a Coding Agent session snapshot')
    session_id = session.get('id') or session.get('sessionId')
    if not _string(session_id):
        raise ValueError('Session snapshot needs an ID')
    app = app or session.get('tool') or 'codingagentlib'
    messages, sequence, turn, latest_assistant = [], 0, 0, None
    if isinstance(session.get('goal'), str) and session['goal']:
        turn += 1
        messages.append({'id': 'goal', 'turnId': f'turn-{turn}', 'sequence': sequence, 'role': 'user', 'text': session['goal'], 'status': 'complete'})
        sequence += 1
    source_events = session.get('events') if isinstance(session.get('events'), list) else []
    events = []
    for index, event in enumerate(source_events):
        event = event if _record(event) else {}
        kind = event.get('kind') or event.get('type') or 'unknown'
        value = event.get('value') if _record(event.get('value')) else event.get('payload') if _record(event.get('payload')) else {'value': event.get('value', event.get('payload'))}
        entry = {'id': event.get('id') if _string(event.get('id')) else f'event-{index}', 'sequence': event.get('index') if type(event.get('index')) is int else event.get('sequence') if type(event.get('sequence')) is int else index, 'type': event.get('type') if _string(event.get('type')) else 'agent.' + re.sub(r'[^A-Za-z0-9._-]', '_', str(kind)), 'payload': {'legacyKind': str(kind), 'legacyValue': value}}
        if _string(event.get('time')):
            entry['occurredAt'] = event['time']
        elif _string(event.get('occurredAt')):
            entry['occurredAt'] = event['occurredAt']
        if type(value.get('step')) is int and value['step'] >= 0:
            entry['turnId'] = f"turn-{value['step']}"
        events.append(entry)
        if event.get('kind') == 'user' and isinstance(value.get('text'), str):
            turn += 1
            messages.append({'id': f'follow-up-{turn}', 'turnId': f'turn-{turn}', 'sequence': sequence, 'role': 'user', 'text': value['text'], 'status': 'complete'})
            latest_assistant = None
            sequence += 1
        elif event.get('kind') == 'session_status' and isinstance(value.get('question'), str):
            messages.append({'id': f"question-{event.get('index', sequence)}", 'turnId': f"turn-{event.get('index', sequence)}", 'sequence': sequence, 'role': 'assistant', 'text': value['question'], 'status': 'complete'})
            sequence += 1
        elif event.get('kind') == 'assistant':
            text = value.get('summary') or value.get('question') or value.get('plan')
            if isinstance(text, str) and text:
                message = {'id': f"assistant-{event.get('index', sequence)}", 'turnId': f"turn-{value.get('step', sequence)}", 'sequence': sequence, 'role': 'assistant', 'text': text, 'status': 'complete'}
                if value.get('status') == 'done':
                    _attach_interaction(message, 'agent.completion/v1', _completion_data(value))
                reflection = value.get('reflection')
                if _record(reflection) and all(_string(reflection.get(key)) for key in ('observation', 'adjustment')):
                    data = {'observation': reflection['observation'], 'adjustment': reflection['adjustment']}
                    if isinstance(reflection.get('evidenceIds'), list) and all(isinstance(item, str) for item in reflection['evidenceIds']):
                        data['evidenceIds'] = reflection['evidenceIds']
                    _attach_interaction(message, 'agent.reflection/v1', data)
                messages.append(message)
                latest_assistant = message
                sequence += 1
        elif event.get('kind') == 'completion':
            if latest_assistant is None:
                summary = value.get('summary')
                if not _string(summary):
                    continue
                latest_assistant = {'id': f"completion-{event.get('index', sequence)}", 'turnId': f"turn-{event.get('index', sequence)}", 'sequence': sequence, 'role': 'assistant', 'text': summary, 'status': 'complete'}
                messages.append(latest_assistant)
                sequence += 1
            _attach_interaction(latest_assistant, 'agent.completion/v1', _completion_data(value))
    return archive_from_messages(conversation_id=session_id, app=app, messages=messages, agent_events=events)
