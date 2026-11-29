"""Real relay and localhost management HTTP integration; synthetic upstream only."""
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest

from server.server import Handler
from server import relay_config
from server.model_hosting import Hosting


class Upstream(BaseHTTPRequestHandler):
    def do_POST(self):
        value = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.server.seen.append(value)
        data = json.dumps({'choices':[{'message':{'content':value['model']}}]}).encode()
        self.send_response(200);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def log_message(self,*args):
        pass


class HostingHTTPTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.upstream=ThreadingHTTPServer(('127.0.0.1',0),Upstream);self.upstream.seen=[]
        self.server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(self.root)))
        self.server.store=relay_config.Store(self.root/'providers.json')
        profiles=[]
        for name in ('a','b'):
            profile=relay_config.preset('litellm');profile.update(id=name,model=name,apiKey='hidden-upstream-secret',
                inputModalities=['text','image'],endpoint='http://127.0.0.1:'+str(self.upstream.server_port)+'/v1/chat/completions')
            profiles.append(profile)
        self.server.store.save({'format':'architex-relay-providers','version':1,'profiles':profiles,'activeProfileId':'a'})
        self.server.model_hosting=Hosting(self.root/'hosting.json',self.server.store)
        self.threads=[threading.Thread(target=server.serve_forever,daemon=True) for server in (self.server,self.upstream)]
        for thread in self.threads:thread.start()
        self.addCleanup(self.stop)

    def stop(self):
        self.server.model_hosting.close()
        for server in (self.server,self.upstream):server.shutdown();server.server_close()
        for thread in self.threads:thread.join()

    def request(self,path='/api/model-hosting',data=None,headers=None,method=None):
        connection=http.client.HTTPConnection('127.0.0.1',self.server.server_port,timeout=5)
        try:
            connection.request(method or ('GET' if data is None else 'POST'),path,None if data is None else json.dumps(data),
                headers or {'Content-Type':'application/json','X-Architex-Admin':'1'})
            response=connection.getresponse();raw=response.read()
            return response.status,json.loads(raw) if raw and response.getheader('Content-Type','').startswith('application/json') else raw
        finally:connection.close()

    def save(self,routes):
        config={'format':'suite-model-hosting','version':1,'models':[],'routes':routes}
        return self.request(data={'action':'save','config':config})

    def chat(self,content,**extra):
        return self.request('/api/chat',{'messages':[{'role':'user','content':content}],**extra},
            {'Content-Type':'application/json','X-Architex-Request':'1'})

    def test_protected_management_persistence_and_no_secret_or_static_exposure(self):
        self.assertEqual(self.request(headers={'X-Architex-Request':'1'})[0],403)
        self.assertEqual(self.request(headers={'X-Architex-Admin':'1','Origin':'https://evil.example'})[0],403)
        status,snapshot=self.request();self.assertEqual(status,200)
        self.assertFalse(snapshot['enabled']);self.assertNotIn('hidden-upstream-secret',json.dumps(snapshot))
        self.assertEqual(self.save({'default':{'kind':'remote','id':'b'}})[0],200)
        self.assertTrue((self.root/'hosting.json').is_file())
        self.assertEqual(self.request('/hosting.json')[0],404)
        self.assertEqual(self.request(data={'action':'start','id':'unknown'})[0],503)
        self.assertEqual(self.request(data={'action':'start','id':'unknown','command':'sh'})[0],400)

    def test_default_per_input_override_explicit_profile_and_stale_revision(self):
        self.assertFalse(self.request('/api/health')[1]['inputModelRouting'])
        self.assertEqual(self.chat('legacy')[1]['text'],'a')
        status,snapshot=self.save({'default':{'kind':'remote','id':'b'},'inputs':{'text':{'kind':'remote','id':'a'}}})
        self.assertEqual(status,200)
        self.assertTrue(self.request('/api/health')[1]['inputModelRouting'])
        self.assertEqual(self.chat('text',routingRevision=snapshot['revision'])[1]['text'],'a')
        media=[{'type':'text','text':'inspect'},{'type':'image_url','image_url':{'url':'data:image/png;base64,AQ=='}}]
        self.assertEqual(self.chat(media)[1]['text'],'b')
        self.assertEqual(self.upstream.seen[-1]['messages'][0]['content'],media)
        self.assertEqual(self.chat('explicit',profileId='b')[1]['text'],'b')
        self.assertEqual(self.chat('stale',routingRevision='outdated')[0],400)
        self.assertEqual(len(self.upstream.seen),4)

    def test_local_route_never_auto_starts(self):
        config={'format':'suite-model-hosting','version':1,'models':[
            {'id':'cpu','repository':'org/model','revision':'a'*40}],
            'routes':{'default':{'kind':'local','id':'cpu'}}}
        self.assertEqual(self.request(data={'action':'save','config':config})[0],200)
        self.assertEqual(self.chat('no implicit launch')[0],503)
        self.assertFalse(self.server.model_hosting.processes)
        self.assertFalse(self.upstream.seen)


if __name__ == '__main__':
    unittest.main()
