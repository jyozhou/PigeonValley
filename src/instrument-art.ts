import { chargeAttacks, tapAttacks } from './content.ts'
import type { ShotVoice } from './sound-cues.ts'

type Point = readonly [x: number, y: number]
type Playing = 'pluck' | 'blow' | 'strike' | 'shake'
const materials = {
  k: '#493844', b: '#805454', w: '#b87f5d', g: '#bd8b50', Y: '#eecc84', f: '#fff0d5',
  t: '#598a82', m: '#98c7ac', s: '#687b93', l: '#afaccc', d: '#785e87',
}
type Span = readonly [x: number, y: number, length: number, color: string]

function model(playing: Playing, grip: Point, rows: string[], mouth?: Point) {
  return { playing, grip, mouth, rows }
}

// Both the hand and the equipment card draw the same native pixels. A is the
// equipment's accent. Grip and mouthpiece are actual pixels on each instrument.
const models = {
  'cliff-gong':model('strike',[4,2],[
    '..ggYgg','..g...g','..g.f.g','..sfAfss','.sfAAAlss','sfAAAAAlss',
    'sAAfAAAAAlss','sAAfAAAlss','sAAAAAlss','.sAAlss','..sss',
  ]),
  'eave-pipes':model('blow',[6,3],[
    '...f..f..f..f','...ls.ls.ls.ls','YgffAAlAAlAAlA','..ggAggAggAggA',
    '...flsAlsAlsAl','....lsAlsAlsAl','......AlsAlsAl','.......lsAlsAl','.........AlsAl','..........lsAl','............Al',
  ],[0,2]),
  'escapement-organ':model('blow',[6,4],[
    '......Y.....','...gggAgYgg','..gAffAAffAg','YgAkkAkkAkkAg','.gAAggAAggAAf',
    '...ggwggwggg','.....w..g','.......Y',
  ],[0,3]),
  'ink-pipa':model('pluck',[5,6],[
    '.........gYg','........gYg','.......gwg','......gYg','....gwgg','..gYfYgw',
    '.gfAAfYgw','gYAAfAfYw','gAAAfgfAw','wAAfgfAAw','.wgAfAgw','..wwggw',
  ]),
  'visitor-conch':model('blow',[5,4],[
    '.........ff','.......lAfYl','......lAAAffl','YgwwggAAflAfAl','.wwggAAlAAAlAl','....sAAfAlffAl',
    '.....lAfAAAls','.....lAAllss','......ssls','.......ss',
  ],[0,3]),
  'carbon-duo':model('blow',[5,4],[
    '...........gm','..........gm','........gmmtt','YgggggggAAmmt','.wwggYAAmt.gg',
    '...tmmmmtggYg','...ttttggAAg','......gAAtg','......gttg',
  ],[0,3]),
  'snowglass-thumb':model('pluck',[4,5],[
    '...slsl','..lffflls','.sAfAfAfls','sAAflflfAls','sAfflflfAAs','sAAAlAlAAls',
    '.sAlAAAAAs','..slAAAls','...slllss','.....ss',
  ]),
  'relay-fife':model('blow',[6,3],[
    '..............gY','...........ggYgg','.......ggYAAgg','YggYgtAAkmg',
    '.wwgAktmg','....ttg','......g','......gY','......tw',
  ],[0,3]),
  'glaze-udu':model('strike',[4,5],[
    '....gYYg','....wgww','.....gYg','....gAAg','..gYfAAAgg',
    '.wAflAAAsAg','wAAfAAAsksAw','wAAffAAAskAw','.wAAAAAAggw','..wAAgggAw','...wwggww',
  ]),
  'feather-sampler':model('strike',[5,5],[
    '.....ggg','...gYfYAYg','..gAfAAAAYg','.gYAAfgAAfAg',
    'gAAfgAAAfgAAg','wAAggYfAAAAAw','.wAAAAAAAAAw','..wwgAAAgww','....wwwww',
  ]),
  'reverse-string':model('pluck',[5,5],[
    '...Yg..Yg','...gY.gY','....gYg','....gwg','..gggggw','.gYfAYfAg',
    'gAfAfgAfAw','wAAfggfAAw','wAfggfgAAw','.gAfAAggw','..gYgggw','....ww',
  ]),
  'bookend-cymbals':model('strike',[5,4],[
    '.......gY','......gYg','...gYggg','..gYfgY...gY','..gAfgg..gYg',
    '.gAfgg..gYg','gAAAgg.gYg','wAggg.gAAgg','.wgwggAfAAw','.....wAAAAgw','......wgggw',
  ]),
  'marsh-khene':model('blow',[5,4],[
    '......m...Y','....m.m.Y.m','....t.m.g.m','YggggAmAgAm','.wwggAAtAtm','....tAAtAtm',
    '....tAtgAg','....tAtgAg','.....tggAg','.....tg.gt','........t',
  ],[0,3]),
  'tunnel-pipe':model('blow',[6,4],[
    '...........gYYY','..........gYAAw','.........gYAAw','YgggggYggAAAw',
    '.wwgggAkkAAw','.....gYAAkw','......gggw','......gYg','.......w',
  ],[0,3]),
  'moonwash-glass':model('strike',[5,6],[
    '.lfll.....lf','.lAfl..lflAl','..lAls.lAfsAl','..slAs.lAlsAs','...sls.slssls','....l...l..l',
    '..ggYgggYggYg','.wAAAsAAAsAAg','..wwwwwwwwww',
  ]),
  'lintel-bell':model('shake',[5,2],[
    '...wwwwwww','..gYggggYg','..w..g..gw','.....g...w','....gYg..w','...gAfAg','.ggAAfAAg',
    '.YAfAAfAY','gYYYYYYYYg','.....g','....gfg',
  ]),
  'bottle-reed':model('blow',[6,4],[
    '..........Yg','.........gAg','.......gmfAt','YggggggAAfg','.wwwwwtAAAm','.....tAfAAAt','.....tAAmtAt',
    '.....tttmmAt','.......tttt',
  ],[0,3]),
  'mortar-gong':model('strike',[5,5],[
    '.........gY','........gAg','.......gYg','..gYYg.gw','gYfAAAYwgg','wffAAAAAAYw','.wAAfgAAAgw',
    '..ggAAAAgw','...gggggw','....wwww',
  ]),
  'paper-glider':model('pluck',[5,5],[
    '.............f','...........ffl','........fffAAl','....gYffAAAAAl','..gfAAfAYAAll','gffAAfAAAll',
    '.wAAAAfls','...wAAfl','....wAls','.....ws',
  ]),
  'tilt-baton':model('blow',[5,3],[
    '..........sf','........sff','.......sAlg','YggggAAlsg','.wwgAAksg','...wgksg','....gg','.....g',
  ],[0,3]),
  'home-viol':model('pluck',[5,6],[
    '........dYg','........Yw','.......gfw','.....wwgw','...gAAgfw','...wffAg','..gAfAAg',
    '.gAfffAw','gAAdAAAAg','gAfffAAg','.ggAAgw','...ggw',
  ]),
  'outpost-chime':model('strike',[5,4],[
    '.....sfs','....sAAAs','..slfffAAls','slAAsssAAAls','.sllAAAls','....sgsg','...gYYAYg',
    '..gAfffAAg','.gYYAAAYYYg','....gYg','.....f',
  ]),
  'cattail-shaker':model('shake',[4,6],[
    '.......gg','.....gAfAg','.....gAAYg','....gAAgg','....gAAg','...gAAYg','...gYgg',
    '..tAt','..tw','..wg','...g',
  ]),
  'rain-clappers': model('strike',[5,6],[
    '.......Yw','..gY..YAAg','.gAfg.YAAg','.wAfg.YAAg','.wAAg.YAAg',
    '..gAfgYAw','..wAgYgAw','...wgYYw','....gYg','.....ww',
  ]),
  'rest-ocarina': model('blow',[5,4],[
    '........m..m','.......mAffAm','......mAAAAAAt','YggggtAAktAkAt',
    '.wwgtAAfAAtAAt','....wAAAAAAAt','.....ttAAtAt','.......tAt','........t',
  ],[0,3]),
  'heel-bells': model('shake',[4,1],[
    '..gYYYYYg','..gYgggYg','..g.g..g','..g.A..Ag','.gAAg.gAAg','gYfAAgYAfg',
    '.gAAYgYAAAg','..gYg..gYYg','...f....fg',
  ]),
  'brass-offbeat': model('blow',[5,3],[
    '.......gY...gY','......gAf..gAf','.....gAf..gAf','YggggAAgggAAw',
    '.wwkAgAgAgAw','...wwgggggw','.....wAAAAw','......gggw',
  ],[0,3]),
  'conch-duple': model('blow',[6,4],[
    '.........mt....m','........mAft..mA','......gmAAlt.mAt','....gYAttAAtgAt',
    'YgggAAtAAAtAAt','.wwgAAAfAAtAt','....wAAtmAtt','.....ttt.At','.........t',
  ],[0,4]),
  'falling-pears': model('shake',[4,2],[
    '.....Ygg','....gY..g','...gYgw..g','..gY..gw.A','..gA...gAff','..gA....AAw',
    '.gAAw...gY','.gAAg.Y','..gY.gAAw','.....YAfg','......gY',
  ]),
  'tailor-spool': model('pluck',[5,6],[
    '...gYYYYg','....gAAw','...gffffw','...wAAAAw','...wffffw','....wAAw','..gYYYYYYg','.....ww',
  ]),
  'awning-fife': model('blow',[5,4],[
    '...........YY','.........YfAAw','.......YffAAAAg','.....YAAtAwAAAg','YggwwAAAtAAwAAw','.wwgAAtAAAgwwg','....wwAAgw','......gg',
  ],[0,4]),
  'feather-rebec': model('pluck',[5,5],[
    '.........gYg','.........gw','........gAw','......ggAw','...wYAAAAw','..wAfffAg','.wAfwAAg','.wAAAfg','..wwwg',
  ]),
  'dunlin-rattle': model('shake',[3,1],[
    '...gYYYg','..gg...gg','..w.....g','..Y.....Y','.gAgg..gAgg','gAffAg.AffAg','gAAAAg.AAAg','..gYg...gYg','...f.....f',
  ]),
  'lotus-frame': model('strike',[5,7],[
    '....mttm','..mAAAAAAt','.tAfAAfAAAt','tAAAfgAAfAAt','.tAAgAAAAgw','..tAAAAAgw','...wwwwwg','.....gw','.....bg',
  ]),
  'notch-cithern': model('pluck',[5,5],[
    '........ggY','......ggYgw','....gAfsww','..gYAfAsw','.gAAfAfAw','gAfsAAww','gAAAww','.www',
  ]),
  'yester-lyre': model('pluck',[5,7],[
    '..lffl..Y','..lAAl..gY','...lAs.lAg','..slAslsAg','.sdAsslAAAg','.slAssAAfAg','..sAAAfAg','...sAAAg','....sgg',
  ]),
  'swallow-bellows': model('blow',[5,5],[
    '.......mttm','.....ttffAAt','...gtmAwwAtt','..ggtAwwAAtt','YgwwAAwAAftt','.ggwAYAAftt','....tAAdtt','.....ttt',
  ],[0,4]),
  'glass-murex': model('blow',[6,4],[
    '.........l...f','.......lfAflfA','.....lfAAAdAAs','...glAAfAldAfl','YggwAAflAflfls','.wwAAAflAdAls','....sAAAAlls','.....sssls',
  ],[0,4]),
  'canopy-tambour': model('strike',[5,7],[
    '....gYYYg','..gYffAAAYg','.gAfAAAAAAg','gYAAAAfAAAYg','.gAAAAAAAg','..YgAAAgY','...wwgww','.....gw',
  ]),
  'quill-loom': model('blow',[5,5],[
    '...........f','........f.mA','......f.A.mA','....f.A.A.mA','YgggAgAgAgAA','.wwAtAtAtAtA','....tAtAtAt','.....t.t.t',
  ],[0,4]),
  'harbor-bow': model('pluck',[6,6],[
    '....lfffll','...lfA..lfAl','..lfAs...sAAl','.lfAss..ssAAl','.lAss.sssAAl','.sAs.ssAAAl','..sAAAAAl','...sAAs','....gw',
  ]),
  'copper-gondola': model('pluck',[6,5],[
    '...........gY','g........gYYg','YA..ffffYAAw','gAggffYAfAw','.gAAfAAfAw','..gAAAAAw','...gwwww','.....ww',
  ]),
  'egg-shaker': model('shake', [5,8], [
    '....YY', '...YfAAb', '..YAAgAAw', '.gAAggAAAw', '.gAAAggAAw', '..gAAAAAw', '...gYAYg', '....ggg', '.....ww', '.....bg',
  ]),
  'willow-chain': model('shake', [4,1], [
    '..gYggggYg', '...gg..gg', '...gt..gt', '..gYt..Ymt', '.tAAg.tAAm', '..tm...tm', '...s', '..lAl', '...s',
  ]),
  'ferry-lute': model('pluck', [5,6], [
    '...........wYf', '..........Ywg', '........wwg', '......wYgg', '...wwgYfg', '.gYAffgg', 'gAAAffg', 'gAkkAAg', 'bAkAAwg', '.wAwwg', '..wwg',
  ]),
  'woodpecker-clave': model('strike', [5,6], [
    '.........Yf', '......w.YYg', '..ww...Ywg', '.wYgw.wgg', '..gYAggg', '...gAAg', '....wYgw', '...wgggwg', '..wgg..bw', '..ww',
  ]),
  'odd-fife': model('blow', [5,3], [
    '.........wfg...m', '.........gAg..tm', '.......YggAgtmtA', 'YgggYwggkAgAAg', '.bbwwwbbggtmt', '...........t',
  ], [0,3]),
  'scree-ocarina': model('blow', [5,4], [
    '.........gg', '.......gYffg', '.....gYAkAAg', 'YgggYAkkAAAw', '.wggAAAkAAgw', '...ggAkkgg', '.....gggg', '......w.Y', '........g',
  ], [0,3]),
  'lime-lapbell': model('strike', [5,4], [
    '..Y........Y', '.gfg.....ggg', '.gAAg...gAAf', '..gAAgggAAAg', '...gYgYAYgg', '....wgAg', '...Ygg.gY', '..gYg..gg', '..ww',
  ]),
  'mirror-crotharp': model('pluck', [4,6], [
    '..........sfY', '.........sls', '........sls', '.....ssfls', '...sAAfls', '..sAAlfAs', '.sAAsfAAls', '.sAflAAlls', '..sfAAlls', '...sllss', '....ss',
  ]),
  'kettle-reed': model('blow', [5,4], [
    '.......ggg', '......Yfggg', '.....gAkkAg', 'YggggAkkgAAg', '.wbgAAAAgAAg', '....gAAAggg', '.....gAgw', '......gg',
  ], [0,3]),
  'reed-loom': model('pluck', [3,6], [
    '............mYm', '.........mtmAtt', '.......mtmAgtt', '.....mttAgmtt', '...mtmAgmttt', '..tmAgmAgmt', '.tmAgmAgtt', 'ttgmAgtt', 'ttggtt', '.tt',
  ]),
  'coast-cabasa': model('shake', [3,7], [
    '......Ygg', '....lfAAfg', '...lAksAgAg', '..sAksAksAA', '..sAffAAAgs', '...sAAggss', '...gww', '..wgg', '.wgg', 'Ywg',
  ]),
  'citrine-pipe': model('blow', [5,3], [
    '............Yf', '.........gYfAg', '......gYfgAkgg', 'YgYwgYAkAwgYAg', '.bggwggwggggg', '.........wY', '..........g',
  ], [0,3]),
  'rain-quiet': model('blow', [4,3], [
    '.........t..mf', '........mtmmAf', '.....mtmAtttm', 'YggmAgtmAAmt', '.wgtttmgttt', '......m..m',
  ], [0,3]),
  'harbor-cymbal': model('strike', [4,3], [
    '.....Yg', '...gYfAg', '.gYAAAAAAYg', 'gYAgYggYAAAg', '.gggggggggg', '....w..ww', '..gYgggYYgg', '.gAAgggAAAYg', '..ggggggggg',
  ]),
  'nest-harp': model('pluck', [5,7], [
    '...m.........Yf', '..mAt......gYAg', '..tm..Y...Yg.g', '...g.gg..g.g.g', '...gY.g.g..g.g', '...gYggg...gg', '....gAfgg.gg', '....gAfgYgg', '....wAAfYg', '.....wwgg',
  ]),
  'glacier-clapper': model('strike', [4,6], [
    '......fl..lf', '....lfAl.sfAl', '...lfAls.fAAs', '...sAlss.lAls', '...sAlss.lAss', '...slls.sfss', '....gYgYgg', '.....gggg', '......sg',
  ]),
  'orange-fanfare': model('blow', [5,4], [
    '.............Yf', '...........gYAg', '........ggYAAAg', 'YggggggYAAAggbg', '.bgwgwYAg..Ygg', '...wgAAAg.gYg', '....gYAg..gg', '.....gggggg',
  ], [0,3]),
  'beacon-psaltery': model('pluck', [4,6], [
    '..........Yfg', '........gYAfsg', '......sflfsAg', '...sslfAlflg', '.sffslAlflsg', 'slAlflAflsg', 'slAsflflsg', '.slslflsg', '..ssllsg', '...sssg',
  ]),
  'wake-chime': model('shake', [4,1], [
    '....gYYg', '....g..g', '...sYgYgs', '..sAAflAAs', '..sAAflAAs', '..sAflAAAs', '.sslAAAAAss', 'sflffffflfls', '....sYg', '.....g',
  ]),
  'two-bar-drum': model('strike', [4,5], [
    '..ssffsss', '.sfAAffAAs', 'slAAAAAAAls', 'sYfggggfYgs', 'sAgkAAkgAAs', 'sAAggAAggAs', '.sgAkgAkgs', '.ssYggYgss', '...w.b.w',
  ]),
  'harrier-pipe': model('blow', [5,4], [
    '.......fm...mt', '......fAAmmmt', '.....tAkkAmm...t', 'YgggmAfmAtmmmmmt', '.wgtAAAAgtttt', '....tmmtt', '.....m',
  ], [0,3]),
  'star-thimble': model('shake', [4,5], [
    '....Y..f', '...gfgYg...f', '..lAAgAAl.lAl', '.lAAggAAAgAs', '.slgggYggs', '...sAs.lAl', '...lAl..s', '....s',
  ]),
  'thaw-slides': model('blow', [5,3], [
    '..............lf', '..........sllfAl', '......sflAlsssss', 'YgglAAAslAflAlss', '.ssllssllllllss', '....s......s', '....ssslllss',
  ], [0,3]),
  'gilt-dulcimer': model('strike', [5,5], [
    '.....Yf....Yf', '....gw....gg', '...gw....gg', '..gYggffggYgg', '.gAffggffggAAg', 'gAfgAAAAffgAAg', '.gYggffggffgYg', '..ggYAYAYgggg', '...gwwwwwwg',
  ]),
  plucked: model('pluck', [3,8], [
    '..........YYg', '.........Yfgg', '.......ggg..Y', '.Y....g.g..gY', '.Yg..g..g..gY',
    '.wggg..g..g.Y', '..g.g..g..gYf', '..wg..g..gYff', '...wg.g.YAffg', '...wgggAfffg',
    '....wAAffwg', '.....wwwg',
  ]),
  twin: model('pluck', [6,9], [
    'fA........Af', 'fAw......wAf', '.AAg....gAA', '.wfgY..Ygfw', '..wggYYggw',
    '..w.g..g.w', '...wg..gw', '...wg..gw', '....gAAg', '....gYYg', '.....ww', '.....bg',
  ]),
  zither: model('pluck', [3,5], [
    '............sAf', '.........ssAffl', '......ssAfAllds', '...ssAfAllldds',
    '.sfAAlllddfds', 'slAlllddfdds', 'sdlllddfdds', '.sdddddds', '..sssss',
  ]),
  'laurel-harp': model('pluck', [6,9], [
    '..m........Yf', '.mmt......YAg', '.tYg.....gAAg', '...gY...YgYg', '..mggY.Yg.g',
    '.mmtggYg..g', '....gg.g.g', '.....g.g.g', '....wggggw', '....wYAYgw', '.....wgYw', '......ww',
  ]),
  reed: model('blow', [5,3], [
    '..........mm.t', '.........mAtt', '.gmm.....tt.....g', 'YAtmtmttmttmttmYA',
    '.tmtmtmttmttmttg', '...........t', '...........m',
  ], [0,3]),
  overtone: model('blow', [4,3], [
    '...........mAAf', '.......mmAAAmt', '.....mAAmttt', 'YmttAtmtmt',
    '.ttmttAAt', '.....tmt', '.....mt',
  ], [0,3]),
  fir: model('blow', [5,2], [
    '...Y.....Y......Y', 'gwwgwwbwwgwbwwwgA', 'YAbgwwbwwgwbbwwgA',
    '.bbgbbbbbgbbbbbg', '..........t', '..........m', '.........mm',
  ], [0,2]),
  horn: model('blow', [5,5], [
    '............Ygg', '...........gYAg', '.........ggAAAw', '........gAAggbw',
    '...wwwggAYgg..w', 'YggwAAAYggb...Y', '.bwAAYgww', '..bwwwb',
  ], [0,5]),
  bellmouth: model('blow', [4,4], [
    '....ggYYg', '..ggAYAYgg', '.YwAAYgAAgw', 'YwwAAwAAwAgw', '.wAAgAAAgAAw',
    '..wAAAAwgAgw', '...wggAAgww', '....wwwww', '......t', '......m',
  ], [0,3]),
  veilpipe: model('blow', [4,3], [
    '.......f..A', '......ff.AAt', '.....tfmAAtt', 'YAggmtAtmtAAY', '.twwttmttmtg',
    '......tmmt', '......mAt', '......mt',
  ], [0,3]),
  'heron-whistle': model('blow', [4,4], [
    '......ff', '.....fAfs', '....sAAs', '...sAAslfffAAAAf', 'YssAAsAAAllsss',
    '.sllllsss', '...sls', '....sY',
  ], [0,4]),
  'star-seed': model('shake', [5,8], [
    '.....Y', '....gfg', '..dgdAdgd', '...dAAAd', 'ggdAfAAdgY', '..dAAAdg',
    '..dgdAd', '.....g', '.....Y', '.....w', '....mm',
  ]),
  resonator: model('strike', [5,0], [
    '....gYg', '....g.g', '...g..g', '..dAA..g', '.dAfAA.dA',
    'dAAldAAlAf', '.dldsAAAds', '.....dAlds', '......dds', '.......d',
  ]),
  sunwheel: model('shake', [6,10], [
    '..Y...Y...Y', '...gYYYYYg', '..gYAfAfAYg', '.gYA.....AYg', 'YgY...Y...YgY',
    '.gYA.....AYg', '..gYAfAfAYg', '...gYYYYYg', '..Y...g...Y', '......g', '......w', '.....ww',
  ]),
  moonchime: model('shake', [5,1], [
    '....gg', '....gYg', '.....g', '...lsAl', '..lAfAAs', '.lAAAsAs', '.sAlAAls',
    'sAAAAllAs', 'lffAAAAll', '....g..s', '....Y..ls', '......sll', '.......l',
  ]),
  'wick-drum': model('strike', [2,5], [
    '......f', '.....YAg', '......w', '..ggYYYYgg', '.gffAAAAffg', '.wYYYggYYYw',
    '..wAwwwAwg', '..wwAwwAwg', '..wAwAAwgg', '..gYYYYYYg', '...gwwwwg',
  ]),
  aftertone: model('strike', [6,1], [
    '.....gYg', '....g.g.g', '...g..g..g', '...sllAAlls', '..sAAfffAAls',
    '.sAflsssAAls', 'sAfls..sAAAs', '.sls..sAAls', '.....sAAls', '....sAAls',
    '.....ssl', '.......Y',
  ]),
  'bud-castanet': model('strike', [4,7], [
    '....f..Y', '..dAffAfY', '.dAAdgAAY', '.dAAg.AAY', '..dAAgAY', '...dAgY', '....wgg', '....wg', '.....Y',
  ]),
  'scissor-reed': model('blow', [4,4], [
    '..........mAf', '........mAAm', '......tmmf', '....tmAg', 'YAtYAg', '.gmt.AAg', '.......tAAm', '.........tmAf',
  ], [0,4]),
  'rain-beads': model('shake', [4,1], [
    '...gYgg', '..gYg.gYg', '..s..s..s', '.mAm.s..s', '.tAt.f..s', '..m.lAl.s', '....sAs.f', '.....s.lAl', '.......sAs', '........s',
  ]),
  'wax-finch': model('blow', [4,4], [
    '.......gg....f', '.....YfAAg..gY', '....gAAkAAgYg', 'YggYAAffAAAg', '.wwgAAAAAAg', '....gAAAg', '.....ggw',
  ], [0,3]),
  'frost-quill': model('pluck', [3,7], [
    '..........lf', '........lfAl', '......lffAl', '....lffAAls', '...lffAAl', '..sfAAls', '..sAAl', '.gsAl', 'gYs', 'gw',
  ]),
  'amber-pipe': model('blow', [4,3], [
    '......gg..f', '....gYAAYYg', '...gAkAkkAAg', 'YYgAAfAkkAfYg', '.gwgAkkAAAg', '....gggggg', '.......bg',
  ], [0,3]),
  'bank-pick': model('pluck', [3,6], [
    '......fl', '....lfAl', '..lffAAs', '.sffAlAs', 'sAAlAAls', 'sAlAAls', '.sAAls', '..sAs', '...s',
  ]),
  'ember-gourd': model('blow', [5,5], [
    '........g', '.......YYg', '......gAAg', '..wg.gAAAg', 'YgggYgAAg', '..wbgAfAAg', '....gAAAAYg', '....gAAAAAg', '.....gAAAg', '......ggg',
  ], [0,4]),
  'storm-fork': model('strike', [3,8], [
    '...f....f', '..lA...lA', '..lA...sA', '..sA...sA', '..sAl.sAs', '...sAAAAs', '....sAls', '....sg', '...gY', '...wg',
  ]),
  'night-tambour': model('strike', [2,5], [
    '...lfffl', '.sllAAAlls', 'lfAAAAAAAfl', 'sfAAlAlAAfs', 'sAAAfffAAAs', '.sAlAAAlAs', '..gYgggYg', '...gl.lg', '....Y.Y',
  ]),
  'swallow-call': model('blow', [5,3], [
    '..........mm..f', '.......mAfm.mAf', '....mAAffm.mAf', 'YfgAAAmtAAAm', '..wgtmmmAAm', '......tmm..mm', '............mf',
  ], [0,3]),
  'lantern-pod': model('shake', [5,1], [
    '....ggg', '...gY.g', '....gYg', '...gAAAg', '..gAfAfAg', '..gAfAfAg', '...gAAAg', '....gYg', '....wgw', '...Y.g.Y',
  ]),
  'kite-spool': model('pluck', [5,6], [
    '.......f', '.....lfAf', '...lfAAAl', '...sAAlAAs', '....lAfAls', '.gYg.sAls', 'gAAAggsl', '.gAg..l', '..g..l', '....Y',
  ]),
  'well-drum': model('strike', [3,5], [
    '...sffffs', '.sffAAlAfs', 'sAAlsllAAAs', 'sAsAAAlAsAs', 'sAgAAAlAgAs', '.sAgAAgAAs', '..sAggAAs', '....ggg',
  ]),
  'snow-pipes': model('blow', [4,3], [
    '..ff.ff.ff.ff', '..lA.lA.lA.lA', 'YgAAgAAgAAgAAg', '..AAsAAsAAsAA', '..sA.sA.sA.sA', '...s.sA.sA.sA', '......s.sA.sA', '.........s.sA', '............s',
  ], [0,2]),
  'rook-censer': model('blow', [5,4], [
    '.......gdg', '....gwgAAYg', '...gAAddAAg', 'YggAfdAAdAAg', '.wwgAAAdAAAg', '....ggAAAYg', '.....gAAAgg', '.......gw',
  ], [0,3]),
  'kiln-plate': model('strike', [6,1], [
    '.....gYg', '.....g.g', '...YffffY', '.gYAAAAdAAg', 'gAAAAAdAAAYg', '.gAAdAAAdAg', '..gAAAdAAg', '....gAAg', '.....gg',
  ]),
  'aurora-zither': model('pluck', [4,6], [
    '..........lfl', '.......lfAffs', '....lfAAlAfls', '..lfAAlAflsAs', '.sAAlAflsAlss', 'sAlAflsAlsss', 'slAflsAlss', 'sslsAlss', '.sssss',
  ]),
  'lark-mirror': model('pluck', [5,6], [
    '....lfff', '...lfAAAl', '..lAflAfls', '..sAfAlAfs', '..sAlAlAAs', '...sAllAs', '....sAAs', '....gYg', '.....w',
  ]),
  'low-tide-conch': model('blow', [5,4], [
    '......lfffl', '....lfAAlAfl', '...lAlsfflAAs', 'YggAAslAAlsAs', '.wwgAAlffAlAs', '....lAAsAlAs', '.....sAAAls', '......ssss',
  ], [0,3]),
}

const equipment = new Map([...tapAttacks, ...chargeAttacks].map(item => [item.id, item]))
function compile(id: string, item: ReturnType<typeof model>) {
  const color = equipment.get(id)!.color
  const inks: Record<string, string> = { ...materials, A: color }
  const pixels: Span[] = []
  item.rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      let end = x + 1
      while (row[end] === row[x]) end++
      if (row[x] !== '.') pixels.push([x, y, end - x, inks[row[x]]])
      x = end
    }
  })
  return { id, playing: item.playing, grip: item.grip, mouth: item.mouth, pixels,
    width: Math.max(...item.rows.map(row => row.length)), height: item.rows.length }
}
export type InstrumentArt = ReturnType<typeof compile>
const library = new Map(Object.entries(models).map(([id, item]) => [id, compile(id, item)]))
export const instrumentArt = (id: string) => library.get(id)
const byVoice: Record<ShotVoice, keyof typeof models> = {
  harp: 'plucked', zither: 'zither', reed: 'reed', horn: 'horn', drum: 'wick-drum', chime: 'moonchime',
}
export function heldInstrumentArt(id?: string, voice: ShotVoice = 'harp') {
  return (id && library.get(id)) || library.get(byVoice[voice])!
}

export function paintInstrument(ctx: CanvasRenderingContext2D, art: InstrumentArt, x: number, y: number, scale = 1) {
  for (const [dx, dy, length, color] of art.pixels) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx * scale, y + dy * scale, length * scale, scale)
  }
}
