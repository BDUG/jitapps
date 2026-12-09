"""Independent standard-library validation for projectiX interchange artifacts."""

from __future__ import annotations

import json
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path


PREFIX = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/projectix-format')
NS = {'p': 'http://schemas.microsoft.com/project'}
XLSX_NS = {'x': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def artifact(extension: str) -> Path:
    return PREFIX / f'project.{extension}' if PREFIX.is_dir() else PREFIX.with_suffix('.' + extension)


def project_xml():
    root = ET.parse(artifact('xml')).getroot()
    assert root.tag == f"{{{NS['p']}}}Project"
    values = {}
    for task in root.findall('.//p:Tasks/p:Task', NS):
        name = task.findtext('p:Name', default='', namespaces=NS)
        note = task.findtext('p:Notes', default='', namespaces=NS)
        links = task.findall('p:PredecessorLink', NS)
        values[name] = (note, links)
    assert values['Design, XML qualified'][0] == 'XML import round-trip note.'
    assert values['Build, qualified'][0] == 'JSON import round-trip note.'
    build_links = values['Build, qualified'][1]
    assert len(build_links) == 1
    assert build_links[0].findtext('p:Type', namespaces=NS) == '1'
    assert build_links[0].findtext('p:LinkLag', namespaces=NS) == '0'
    resources = {item.findtext('p:Name', namespaces=NS) for item in root.findall('.//p:Resources/p:Resource', NS)}
    assert {'Design', 'Engineering'}.issubset(resources)


def project_json():
    value = json.loads(artifact('json').read_text(encoding='utf-8'))
    assert value['name'] == 'Qualified project plan'
    tasks = {item['id']: item for item in value['tasks']}
    assert tasks['design']['name'] == 'Design, XML qualified'
    assert tasks['design']['notes'] == 'XML import round-trip note.'
    assert tasks['build']['name'] == 'Build, qualified'
    assert tasks['build']['notes'] == 'JSON import round-trip note.'
    assert tasks['build']['predecessors'] == [{'id': 'design', 'type': 'FS', 'lag': 0}]


def svg_artifact():
    root = ET.parse(artifact('svg')).getroot()
    assert root.tag == '{http://www.w3.org/2000/svg}svg'
    text = ' '.join((item.text or '') for item in root.iter())
    titles = ' '.join(item.text or '' for item in root.iter('{http://www.w3.org/2000/svg}title'))
    assert 'Qualified project plan' in text
    assert 'Design, XML qualified' in titles
    assert 'Build, qualified' in titles


def drawio_artifact():
    root = ET.parse(artifact('drawio')).getroot()
    assert root.tag == 'mxfile'
    diagram = root.find('diagram')
    assert diagram is not None
    text = ' '.join((item.get('value') or '') for item in diagram.iter())
    assert 'Design, XML qualified' in text
    assert 'Build, qualified' in text
    assert any(item.get('edge') == '1' for item in diagram.iter('mxCell'))


def cell_text(cell, shared):
    if cell.get('t') == 's':
        index = cell.findtext('x:v', default='', namespaces=XLSX_NS)
        return shared[int(index)] if index else ''
    inline = cell.find('x:is/x:t', XLSX_NS)
    return inline.text if inline is not None else cell.findtext('x:v', default='', namespaces=XLSX_NS)


def rows(sheet, shared):
    result = []
    for row in sheet.findall('.//x:sheetData/x:row', XLSX_NS):
        cells = {cell.get('r', '').rstrip('0123456789'): cell_text(cell, shared) for cell in row.findall('x:c', XLSX_NS)}
        result.append(cells)
    return result


def xlsx_artifact():
    with zipfile.ZipFile(artifact('xlsx')) as archive:
        names = set(archive.namelist())
        assert {'xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml', 'xl/worksheets/sheet4.xml'} <= names
        workbook = ET.fromstring(archive.read('xl/workbook.xml'))
        sheet_names = [item.get('name') for item in workbook.findall('.//x:sheets/x:sheet', XLSX_NS)]
        assert sheet_names == ['Tasks', 'Dependencies', 'Project', 'Gantt']
        strings = []
        if 'xl/sharedStrings.xml' in names:
            shared = ET.fromstring(archive.read('xl/sharedStrings.xml'))
            strings = [
                ''.join(part.text or '' for part in item.findall('.//x:t', XLSX_NS))
                for item in shared.findall('x:si', XLSX_NS)
            ]
        sheets = [
            ET.fromstring(archive.read(f'xl/worksheets/sheet{index}.xml'))
            for index in range(1, len(sheet_names) + 1)
        ]
        task_rows = rows(sheets[0], strings)
        design = next(row for row in task_rows if row.get('C') == 'Design, XML qualified')
        build = next(row for row in task_rows if row.get('C') == 'Build, qualified')
        assert design.get('B') == 'design' and design.get('D') == 'phase'
        assert design.get('J') == 'Design' and design.get('N') == 'XML import round-trip note.'
        assert build.get('B') == 'build' and build.get('D') == 'phase'
        assert build.get('J') == 'Engineering' and build.get('N') == 'JSON import round-trip note.'
        dependencies = rows(sheets[1], strings)
        assert any(row.get('A') == 'build' and row.get('C') == 'design' and row.get('E') == 'FS' and row.get('F') == '0' for row in dependencies)
        project = rows(sheets[2], strings)
        assert ['Qualified project plan', 'Monday–Friday, 8 hours/day'] == [
            next((row.get('B') for row in project if row.get('A') == label), None)
            for label in ('Name', 'Working calendar')
        ]
        gantt = rows(sheets[3], strings)
        assert any('Design, XML qualified' in row.values() for row in gantt)
        styles = ET.fromstring(archive.read('xl/styles.xml'))
        fills = styles.find('x:fills', XLSX_NS)
        assert fills is not None and len(fills) >= 3


if __name__ == '__main__':
    project_xml()
    project_json()
    svg_artifact()
    drawio_artifact()
    xlsx_artifact()
    print('PASS projectiX artifacts: independent XML/JSON, SVG, draw.io and XLSX semantics.')
