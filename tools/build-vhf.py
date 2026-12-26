"""Build the game's Brazilian VHF lines locally using Piper 1.9.2 and FFmpeg.

Pass a directory containing pt_BR-{cadu,jeff,faber}-medium.onnx plus
the matching .onnx.json files. Only the rendered dialogue goes in the game.
https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR
"""
import base64
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

from piper_tts import PiperVoice, SynthesisConfig

texts={
'cadu':{
'hourOut':'Plataforma, aqui embarcação de apoio. Informo uma hora fora. Câmbio.',
'hour65':'Pê sessenta e cinco, aqui embarcação de apoio. Informo uma hora fora. Câmbio.',
'email':'Plataforma, lista de verificação enviada por e-mail. Aguardamos autorização.',
'boatCall':'Bote de apoio, aqui pê ésse vê. Solicito retirada da barreira de contenção.',
'startMain':'Praça de máquinas, aqui passadiço. Pode dar partida nos motores principais.',
'requestAcu':'Açu, vê tê ésse, aqui pê ésse vê. Máquinas prontas. Como está o tráfego? Solicito saída.',
'requestMac':'Imbetiba, aqui pê ésse vê. Máquinas prontas. Solicito informação de tráfego e autorização de saída.',
'callAcu':'Açu, vê tê ésse. Aqui, pê ésse vê. Informo chegada e solicito atracação.',
'callMacae':'Imbetiba, aqui pê ésse vê. Informo chegada e solicito atracação.',
'entry':'Lista de verificação concluída. Tudo em ordem. Solicito entrada.',
'departure':'Operação concluída no cais. Solicito autorização para saída pelo canal.',
'drift':'Plataforma, aqui pê ésse vê. Informo chegada e início do teste de deriva.',
'report':'Teste concluído. Seguem os dados de deriva. Câmbio.',
'delay':'Ainda temos pendências. Vamos aguardar do lado de fora.',
'cancel':'Teste de deriva interrompido. Aguarde nova chamada.',
'copy':'Açu, aqui pê ésse vê. Recebo alto e claro. Câmbio.',
'bag':'Posição estabilizada. Bégue de referências pronto para içamento.',
'connected':'Mangote amarrado e conectado ao manifôlde. Câmbio.',
'back':'Operação concluída. Iniciando retorno à base.',
},
'jeff':{
'queue':'Embarcação de apoio, siga para o fundeio indicado e aguarde nossa chamada.',
'turn':'Embarcação de apoio, é a sua vez. Confirme a lista de entrada pelo rádio.',
'deploy':'Embarcação amarrada. O bote vai passar a barreira de contenção.',
'secured':'Barreira instalada. Pode iniciar a operação no cais.',
'finished':'Atenção, pê ésse vê. Operação encerrada. Chame o bote para retirar a barreira.',
'boatReply':'Bote de apoio na escuta. Vamos recolher a barreira.',
'boatDone':'Barreira recolhida. Bote safo. Pode chamar a praça de máquinas.',
'mainReady':'Passadiço, aqui máquinas. Motores principais em funcionamento.',
'departClear':'Tráfego livre. Saída autorizada. Pode largar os cabos.',
'departHold':'Aguarde amarrado. Tráfego em manobra. Chame novamente para confirmar a saída.',
'yardReady':'Barreira recolhida. Área livre para a docagem.',
'acu':'Aqui Açu, vê tê ésse. Informe sua chegada. Câmbio.',
'macae':'Aqui Imbetiba. Informe sua chegada. Câmbio.',
'portCheck':'Chegada registrada. Confirme a lista de verificação para entrada no porto.',
'acuClear':'Aqui Açu, vê tê ésse. Entrada autorizada. Prossiga para o berço designado.',
'macaeClear':'Aqui Imbetiba. Entrada autorizada. Prossiga para o berço designado.',
'out':'Saída autorizada. Pode iniciar a desamarração. Boa viagem.',
'portWait':'Ciente. Aguarde nova autorização para entrada.',
'traffic':'Atenção, embarcação de apoio. Verifique o tráfego pela proa.',
'demo':'Embarcação de apoio, aqui Açu. Teste de rádio. Como me recebe?',
},
'faber':{
'hourAck':'Compreendido. Quando estiver próximo, faça o teste de deriva e informe o resultado.',
'review':'E-mail recebido. Aguarde a conferência fora dos quinhentos metros.',
'busy':'Há outra embarcação operando nesse bordo. Aguarde nossa chamada fora dos quinhentos metros.',
'gearBack':'Vamos devolver o prisma e o Ráda escã no bégue. Atenção no convés.',
'unit':'Embarcação de apoio, aqui plataforma. Informe sua chegada. Câmbio.',
'standby':'Ciente. Mantenha-se fora dos quinhentos metros e informe o resultado.',
'unitCheck':'Deriva recebida. Confirme a lista de verificação antes da entrada.',
'unitWait':'Ciente. Aguarde fora dos quinhentos metros.',
'BBv':'Entrada autorizada nos quinhentos metros. Plataforma a bombordo. Guindaste de vante.',
'BBr':'Entrada autorizada nos quinhentos metros. Plataforma a bombordo. Guindaste de ré.',
'BEv':'Entrada autorizada nos quinhentos metros. Plataforma a boreste. Guindaste de vante.',
'BEr':'Entrada autorizada nos quinhentos metros. Plataforma a boreste. Guindaste de ré.',
'recall':'Atenção, vento forte. Operação suspensa. Afaste-se para fora dos quinhentos metros.',
'resume':'Condições favoráveis. Repita o teste de deriva e solicite nova entrada.',
'pickup':'Ciente. Guindaste a caminho para recolher o bégue.',
'received':'Referências recebidas. Podemos prosseguir com a operação.',
'hose':'Atenção no convés. Guindaste baixando o mangote.',
'returnHose':'Ciente. Vamos recolher o mangote.',
}}

# Modular calls allow the current manifest number, cargo and landing bay
# to be announced independently of the next random service order.
for kind, name in [('container','contêiner'), ('reefer','contêiner refrigerado'),
                   ('basket','cesta offshore'), ('tree','árvore de natal'),
                   ('pipes','feixe de tubos'), ('skid','esquide')]:
    texts['jeff']['dock_'+kind] = f'Passadiço e convés, aqui guindaste do cais. Segue {name}.'
    texts['faber']['back_'+kind] = f'Convés, aqui guindaste da plataforma. Retornando {name}.'
for number in range(1, 31):
    texts['jeff'][f'item{number}'] = f'Item {number} do manifesto.'
    if number <= 10:
        texts['faber'][f'return{number}'] = f'Item {number} de retorno.'
        for side, word in [('BB','bombordo'),('BE','boreste')]:
            texts['cadu'][f'bay{side}{number}'] = f'Guindaste, convés. Baia {number}, a {word}.'
texts['cadu']['bridgeDeck'] = 'Passadiço ciente. Convés, confirme o assentamento.'
texts['jeff']['valves'] = 'Central, aqui máquinas. Válvulas alinhadas para transferência de lastro.'
texts['jeff']['ballastDone'] = 'Passadiço, aqui central. Transferência de lastro concluída. Bomba parada.'


def caption(line):
    for origin, display in [('pê ésse vê', 'PSV'), ('vê tê ésse', 'VTS'),
                            ('bégue', 'bag'), ('Bégue', 'Bag'), ('manifôlde', 'manifold'), ('Ráda escã', 'RadaScan'), ('Pê sessenta e cinco','P-65')]:
        line = line.replace(origin, display)
    return line


def render(voice, line, wav, audio):
    config = SynthesisConfig(length_scale=.98, noise_scale=.48, noise_w_scale=.32, sentence_silence=.05)
    with wave.open(str(wav), 'wb') as f:
        voice.synthesize_wav(line, f, config)
    filters = ('highpass=f=290,lowpass=f=3450,equalizer=f=1760:t=q:w=1.2:g=2,'
               'acompressor=threshold=0.075:ratio=3:attack=6:release=65,loudnorm=I=-17:TP=-2:LRA=6')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(wav), '-af', filters,
                    '-ac', '1', '-ar', '16000', '-b:a', '32k', '-write_xing', '1',
                    '-map_metadata', '-1', str(audio)], check=True)


def build(models, cache):
    roles = {'cadu': 'PSV', 'jeff': 'Porto', 'faber': 'Plataforma'}
    clips = {}
    for speaker, script in texts.items():
        voice = None
        for key, line in script.items():
            mp3 = cache / (key + '.mp3')
            if not mp3.is_file():
                if voice is None:
                    voice = PiperVoice.load(models / f'pt_BR-{speaker}-medium.onnx')
                render(voice, line, cache / 'voice.wav', mp3)
            role = ('Bote' if key in ('boatReply', 'boatDone', 'yardReady') else
                    'Máquinas' if key == 'mainReady' else roles[speaker])
            if key.startswith(('dock_', 'item')):
                role = 'Guindaste do cais'
            elif key.startswith(('back_', 'return')) and key != 'returnHose':
                role = 'Guindaste da plataforma'
            elif key.startswith('bay'):
                role = 'Convés'
            elif key in ('valves','ballastDone'):
                role = 'Máquinas'
            clips[key] = {'role': role, 'text': caption(line),
                          'audio': base64.b64encode(mp3.read_bytes()).decode()}
    path = Path(__file__).resolve().parents[1] / 'vhf.js'
    path.write_text('// Generated by tools/build-vhf.py. Original simulated dialogue.\n'
                    'const VhfAudio=' + json.dumps(clips, ensure_ascii=False, indent=1) + ';\n',
                    encoding='utf-8')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        build(Path(sys.argv[1]), Path(tmp))
