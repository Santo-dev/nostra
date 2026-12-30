// Le cahier : un recueil de lettres courtes entre Francesco et Giuseppa, et le poème à la fin (décision de Santo, 27 décembre 2026). Les mots, et ce que l'oreille accepte. Tout le sicilien est à faire relire par un locuteur.
// mot : [sicilien, français, phrase à trou, traduction, pièges, autres graphies acceptées]
export const W = {
  suli: ['suli', 'le soleil', 'Quannu nesci u _, caminu.', 'Quand le soleil sort, je marche.', ['sali', 'sulu', 'sira']],
  mari: ['mari', 'la mer', 'Talìa u _!', 'Regarde la mer !', ['mali', 'mani', 'marti']],
  hiuri: ['hiuri', 'la fleur', 'Stu _ ciàura!', 'Cette fleur sent bon !', ['hiumi', 'hiatu', 'hiamma'], ['ciuri', 'sciuri', 'hjuri']],
  arvulu: ['àrvulu', 'l’arbre', 'St’_ è vecchiu assà.', 'Cet arbre est très vieux.', ['ànciulu', 'àliva', 'àrgiu'], ['arburu']],
  tia: ['tia', 'toi', 'Chistu è pi _.', 'Ceci est pour toi.', ['tila', 'tiu', 'tinu']],
  occhi: ['occhi', 'les yeux', 'Havi l’_ beddri.', 'Elle a de beaux yeux.', ['ossa', 'ogliu', 'ottu']],
  pensu: ['pensu', 'je pense', 'Iu _ sempri a tia.', 'Je pense toujours à toi.', ['pensa', 'pensi', 'persu'], ['penzu']],
  aspettu: ['aspettu', 'j’attends', 'T’_ ccà.', 'Je t’attends ici.', ['aspettanu', 'rispettu', 'affettu']],
  beddru: ['beddru', 'beau', 'Talìa chi _ suli!', 'Regarde quel beau soleil !', ['beddra', 'beddri', 'bonu'], ['beddu']],
  matri: ['matri', 'la mère', 'Me _ canta sempri.', 'Ma mère chante toujours.', ['mastru', 'mari', 'manu']],
  stiddra: ['stiddra', 'l’étoile', 'Talìa, na _!', 'Regarde, une étoile !', ['stiddri', 'sidda', 'stadda'], ['stidda']],
  petra: ['petra', 'la pierre', 'Sta _ è antica.', 'Cette pierre est ancienne.', ['petru', 'patri', 'pisci']],
  // Les douze mots d'Aragona (lot 2) : ceux des lettres
  casa: ['casa', 'la maison', 'Trasi, sta _ è to.', 'Entre, cette maison est à toi.', ['cosa', 'cascia', 'cani']],
  chiavi: ['chiavi', 'la clé', 'Haiu a _ d’a porta.', 'J’ai la clé de la porte.', ['chiovu', 'chiesa', 'chianu']],
  acqua: ['acqua', 'l’eau', 'L’_ è frisca.', 'L’eau est fraîche.', ['acchi', 'agnu', 'accura']],
  cori: ['cori', 'le cœur', 'Mi batti u _.', 'Mon cœur bat.', ['curri', 'corpu', 'cosi']],
  manu: ['manu', 'la main', 'Dammi a _!', 'Donne-moi la main !', ['mari', 'mastru', 'muru']],
  nomu: ['nomu', 'le nom', 'U me _ è Nzulu.', 'Mon nom est Nzulu.', ['nuddru', 'novu', 'nivi']],
  strata: ['strata', 'la rue', 'Sta _ acchiana sempri.', 'Cette rue monte toujours.', ['strati', 'strittu', 'stampa']],
  pani: ['pani', 'le pain', 'U _ è ancora caudu.', 'Le pain est encore chaud.', ['patri', 'peri', 'pinna']],
  luci: ['luci', 'la lumière', 'Astuta a _!', 'Éteins la lumière !', ['duci', 'lupu', 'latti']],
  duci: ['duci', 'doux, sucré', 'Stu cannolu è _.', 'Ce cannolo est sucré.', ['luci', 'dui', 'dicu']],
  jornu: ['jornu', 'le jour', 'Veni ccà ogni _.', 'Il vient ici chaque jour.', ['furnu', 'jocu', 'cornu'], ['giornu', 'iornu']],
  amuri: ['amuri', 'l’amour', 'L’_ è comu u mari.', 'L’amour est comme la mer.', ['amaru', 'amicu', 'umuri']],
  // Les onze mots de la Vallée (lot 3), en plus de ceux du poème
  ventu: ['ventu', 'le vent', 'U _ porta i paroli.', 'Le vent porte les mots.', ['vinu', 'venti', 'lentu']],
  crapa: ['crapa', 'la chèvre', 'A _ mancia tutti cosi.', 'La chèvre mange tout.', ['crapi', 'crapu', 'carta']],
  porta: ['porta', 'la porte', 'A _ è aperta.', 'La porte est ouverte.', ['portu', 'petra', 'torta']],
  celu: ['celu', 'le ciel', 'U _ è senza nuvuli.', 'Le ciel est sans nuages.', ['cera', 'celi', 'meli']],
  luna: ['luna', 'la lune', 'Stasira a _ è china.', 'Ce soir, la lune est pleine.', ['lana', 'luni', 'luci']],
  notti: ['notti', 'la nuit', 'Di _ si vìdinu i stiddri.', 'La nuit, on voit les étoiles.', ['noci', 'jornu', 'otti']],
  terra: ['terra', 'la terre', 'Sta _ è russa.', 'Cette terre est rouge.', ['tettu', 'trenu', 'terri']],
  aliva: ['aliva', 'l’olive', 'St’_ è ancora virdi.', 'Cette olive est encore verte.', ['alivi', 'saliva', 'acqua'], ['oliva', 'auliva']],
  vuci: ['vuci', 'la voix', 'Canta cu na _ fina.', 'Elle chante d’une voix fine.', ['duci', 'luci', 'cruci']],
  focu: ['focu', 'le feu', 'Addruma u _!', 'Allume le feu !', ['jocu', 'foci', 'pocu']],
  figliu: ['figliu', 'le fils', 'Me _ travaglia luntanu.', 'Mon fils travaille loin.', ['fogliu', 'figli', 'filu'], ['figghiu']],
};
// Chez Pippinu, un autre ordre peut être juste aussi (professeur, 28 décembre 2026)
export const ORDRES = { suli: ['caminu quannu nesci u suli'], jornu: ['ogni jornu veni ccà'], luna: ['a luna è china stasira', 'a luna stasira è china'], notti: ['i stiddri si vìdinu di notti'], matri: ['sempri canta me matri', 'me matri sempri canta'], pensu: ['iu pensu a tia sempri', 'sempri iu pensu a tia'], chiavi: [], hiuri: [], pani: ['ancora caudu è u pani', 'u pani è caudu ancora'], figliu: ['luntanu travaglia me figliu'], aliva: ['st’aliva è virdi ancora', 'st’aliva ancora è virdi'] };
// Chez Don Tanu, les mauvais sens : la même phrase à un détail près. Aucun ne doit pouvoir être juste (« havi » veut dire il ou elle)
export const SENS = {
  suli: ['Quand le soleil se couche, je marche.', 'Quand la lune sort, je marche.', 'Quand le soleil sort, je chante.'],
  mari: ['Regarde le mur !', 'Va à la mer !', 'Montre-moi la mer !'],
  hiuri: ['Cette fleur est rouge !', 'Ces fleurs sentent bon !', 'Ce pain sent bon !'],
  arvulu: ['Cet arbre est très grand.', 'Cet homme est très vieux.', 'Cet arbre n’est pas vieux.'],
  tia: ['Ceci est pour moi.', 'Ceci est à cause de toi.', 'Celle-là est pour lui.'],
  occhi: ['Elle a de belles mains.', 'Elle ferme les yeux.', 'Elle a un beau chapeau.'],
  pensu: ['Tu penses toujours à moi.', 'Je ne pense jamais à toi.', 'Je chante toujours pour toi.'],
  aspettu: ['Je t’attends là-bas.', 'Tu m’attends ici.', 'Je te cherche ici.'],
  beddru: ['Regarde, le soleil se couche !', 'Regarde quelle belle mer !', 'Quel soleil, aujourd’hui !'],
  matri: ['Ma mère ne chante jamais.', 'Mon père chante toujours.', 'Ta mère chante toujours.'],
  stiddra: ['Regarde, une école !', 'Éteins les étoiles !', 'Regarde, une pierre !'],
  petra: ['Cette pierre est lourde.', 'Cette porte est ancienne.', 'Ces pierres sont anciennes.'],
  casa: ['Sors, cette maison est à moi.', 'Entre, cette maison est vide.', 'Entre, cette chaise est à toi.'],
  chiavi: ['J’ai perdu la clé de la porte.', 'J’ai la clé de la voiture.', 'Tu as la clé de la porte.'],
  acqua: ['L’eau est chaude.', 'L’air est frais.', 'L’eau est loin.'],
  cori: ['Mon cœur est froid.', 'Ton cœur bat.', 'Ma tête tourne.'],
  manu: ['Donne-moi le pain !', 'Montre-moi ta main !', 'Lave-toi les mains !'],
  nomu: ['Ton nom est Nzulu.', 'Mon ami est Nzulu.', 'Je cherche Nzulu.'],
  strata: ['Cette rue descend toujours.', 'Cette rue est toujours vide.', 'Cet escalier monte toujours.'],
  pani: ['Le pain est déjà froid.', 'Le café est encore chaud.', 'Le pain n’est pas encore prêt.'],
  luci: ['Allume la lumière !', 'Éteins le feu !', 'Ferme la porte !'],
  duci: ['Ce cannolo est salé.', 'Ce café est sucré.', 'Ce cannolo est petit.'],
  jornu: ['Il vient ici chaque nuit.', 'Il part d’ici chaque jour.', 'Il vient ici un jour sur deux.'],
  amuri: ['L’amour est plus grand que la mer.', 'La mort est comme la mer.', 'L’amour est comme le miel.'],
  ventu: ['Le vent emporte les feuilles.', 'Le vent ferme les portes.', 'La mer porte les mots.'],
  crapa: ['La chèvre ne mange rien.', 'Le chien mange tout.', 'La chèvre dort toute la journée.'],
  porta: ['La porte est fermée.', 'La fenêtre est ouverte.', 'La porte est vieille.'],
  celu: ['Le ciel est plein de nuages.', 'La mer est sans vagues.', 'Le ciel est sans étoiles.'],
  luna: ['Ce soir, il n’y a pas de lune.', 'Demain, la lune sera pleine.', 'Ce soir, la mer est calme.'],
  notti: ['Le jour, on ne voit pas les étoiles.', 'La nuit, on voit la mer.', 'La nuit, on entend les grillons.'],
  terra: ['Cette terre est noire.', 'Cette pierre est rouge.', 'Cette terre est à moi.'],
  aliva: ['Cette olive est déjà noire.', 'Cette feuille est encore verte.', 'Cette olive est trop salée.'],
  vuci: ['Elle chante d’une voix grave.', 'Elle parle d’une voix fine.', 'Elle chante sans voix.'],
  focu: ['Éteins le feu !', 'Allume la lumière !', 'Regarde le feu !'],
  figliu: ['Mon fils travaille ici.', 'Ton fils travaille loin.', 'Mon père travaille loin.'],
};
// Mots proches par le sens : de bons pièges quand on traduit ; jamais ensemble quand Carmela mime
export const COUSINS = [['suli', 'luna', 'stiddra', 'luci', 'celu'], ['jornu', 'notti', 'luna', 'luci'], ['mari', 'acqua', 'ventu', 'terra'], ['manu', 'occhi', 'cori', 'vuci'], ['matri', 'figliu', 'tia', 'nomu'], ['casa', 'porta', 'chiavi', 'strata'], ['arvulu', 'aliva', 'hiuri', 'terra'], ['pani', 'aliva', 'acqua', 'duci'], ['petra', 'terra', 'strata', 'casa'], ['focu', 'suli', 'luci', 'ventu'], ['pensu', 'aspettu', 'amuri', 'cori'], ['beddru', 'duci', 'amuri'], ['crapa', 'figliu', 'aliva', 'petra']];
const MIME = [['matri', 'figliu'], ['beddru', 'duci'], ['chiavi', 'porta'], ['stiddra', 'notti', 'luna'], ['suli', 'luci', 'celu'], ['mari', 'manu'], ['cori', 'amuri']]; export const confus = (a, b) => MIME.some(l => l.includes(a) && l.includes(b));
// Carmela ne parle pas : elle mime. Une devinette par mot, sans jamais dire le mot français
export const GESTE = {
  suli: 'Elle lève les bras en rond au-dessus de sa tête et plisse les yeux, éblouie.', mari: 'Sa main monte et descend, monte et descend, comme sur des vagues.', hiuri: 'Elle respire quelque chose au bout de ses doigts et sourit.', arvulu: 'Un bras droit comme un tronc, et des doigts qui frémissent tout en haut.',
  tia: 'Elle te pointe du doigt, tout simplement.', occhi: 'Deux doigts vers son visage, puis deux doigts vers le tien : « Je te vois ! »', pensu: 'Un doigt sur la tempe, le regard perdu au loin.', aspettu: 'Elle tape du pied, regarde la route, soupire, et regarde encore.',
  beddru: 'Elle embrasse le bout de ses doigts et ouvre la main : « Mmm ! »', matri: 'Elle berce un bébé dans ses bras.', stiddra: 'Elle pointe là-haut, dans le noir, puis ouvre et ferme la main : ça scintille.', petra: 'Elle soulève quelque chose de très lourd et de très dur. Ouf !',
  casa: 'Ses mains dessinent un toit, puis quatre murs.', chiavi: 'Elle tourne quelque chose dans une serrure. Clic !', acqua: 'Elle se penche et boit dans ses paumes.', cori: 'Elle tape sa poitrine : boum, boum. Boum, boum.', manu: 'Elle te salue et remue ses cinq doigts.', nomu: 'Elle se montre du pouce et bombe le torse : « Moi, c’est Carmela ! »',
  strata: 'Deux doigts marchent, tout droit, très longtemps.', pani: 'Elle coupe une tranche, bien croustillante, et croque dedans.', luci: 'Elle appuie sur un interrupteur, et tout s’éclaire.', duci: 'Elle se lèche les doigts un par un, les yeux fermés.', jornu: 'Elle s’étire, se lève, s’affaire, puis bâille : du matin jusqu’au soir.', amuri: 'Elle serre quelqu’un d’invisible contre elle et bat des cils.',
  ventu: 'Elle gonfle les joues, souffle très fort, et retient son foulard.', crapa: 'Deux doigts en cornes sur le front : « Mèèè ! »', porta: 'Toc, toc, toc. Elle attend un peu, puis elle pousse.', celu: 'La tête en arrière, elle ouvre les bras vers tout là-haut, tout ce bleu.', luna: 'Du bout du doigt, elle dessine un croissant, puis un grand rond pâle.', notti: 'Elle pose la joue sur ses mains et ronfle un peu.',
  terra: 'Elle se baisse, en prend une poignée, et la laisse couler entre ses doigts.', aliva: 'Elle fait rouler une petite bille entre deux doigts, la goûte et crache le noyau.', vuci: 'Une main sur la gorge, elle chante une longue note.', focu: 'Elle se réchauffe les mains, puis retire vite un doigt : « Aïe ! »', figliu: 'Une main montre un tout-petit, puis un grand : « C’est moi qui l’ai fait ! »' };
// Les douze mots du poème : il faut les avoir tous pour lire la dernière page
export const POEME = ['suli', 'mari', 'hiuri', 'arvulu', 'tia', 'occhi', 'pensu', 'aspettu', 'beddru', 'matri', 'stiddra', 'petra'];
export const K = Object.keys(W);
// Les quatre mots au carreau bleu : le jeu sait vérifier leur son. À l'oreille : avant, consonne, après
export const BLEU = { beddru: ['ddr', 'be', 'd', 'u'], stiddra: ['ddr', 'sti', 'd', 'a'], matri: ['tr', 'ma', 't', 'i'], petra: ['tr', 'pe', 't', 'a'] };
export const POEM = [
  ['Quannu nesci u {suli}, {pensu} a {tia}.', 'Quand sort le {suli:soleil}, je {pensu:pense} à {tia:toi}.'],
  ['{beddru:Beddru} è u {mari}, ma cchiù beddri sunnu l’{occhi} to.', '{beddru:Belle} est la {mari:mer}, mais plus beaux sont tes {occhi:yeux}.'],
  ['Sutta l’{arvulu}, supra sta {petra}, t’{aspettu}.', 'Sous l’{arvulu:arbre}, sur cette {petra:pierre}, je t’{aspettu:attends}.'],
  ['Ti portu un {hiuri} d’u jardinu di me {matri}, e na {stiddra}.', 'Je t’apporte une {hiuri:fleur} du jardin de ma {matri:mère}, et une {stiddra:étoile}.'],
];
// Le temple dessiné à la plume en bas de la page
const TEMPLE = '<svg class="temple" viewBox="0 0 200 74" fill="none" stroke="#4a3020" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M34 25 99 5l66 19M36 25q64-2 128-1M37 31q63-1 126 0M39 31v-6M162 31v-6M30 62q70-2 141 0M24 68q76-2 153 0"/><path d="M44 32v29M52 32v29M65 32v29M73 32v29M86 32v29M94 32v29M107 32v29M115 32v29M128 32v29M136 32v29M149 32v29M157 32v29"/><path d="M8 69q6-13 12-4M182 66q5-15 9 2" stroke-width="1.6"/></svg>';
// Les lettres, dans l'ordre du cahier. mot : celui que la page apprend quand on la ramasse. Prénoms donnés par Santo ; histoire inventée, validée par lui.
const PLUME = b => `<svg class="croquis" viewBox="0 0 120 64" fill="none" stroke="#4a3020" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const LETTRES = [
  { id: 'l1', mot: 'manu', ou: 'Au belvédère, près de l’église', de: 'Francesco', l: [
    ['A {tia}, ca un sacciu cu si’:', 'À {tia:toi}, dont je ne sais rien :'],
    ['oi ti vitti a la funtana, cu l’{acqua} ni i {manu}.', 'aujourd’hui je t’ai vue à la fontaine, l’{acqua:eau} dans les {manu:mains}.'],
    ['Un sacciu u to {nomu}. Ma u me {cori} già ti canusci.', 'Je ne sais pas ton {nomu:nom}. Mais mon {cori:cœur} te connaît déjà.']],
    c: PLUME('<path d="M60 2v13M54 5q-2 8 1 13M66 5q2 8-1 13" stroke-width="1.6"/><path d="M28 27q4-5 8 1l6 8M42 36q-1-10 6-8l8 12q3 6 3 13M28 27q-4 14 6 22 8 6 9 13M92 27q-4-5-8 1l-6 8M78 36q1-10-6-8l-8 12q-3 6-3 13M92 27q4 14-6 22-8 6-9 13M48 28q12 6 24 0"/>') },
  { id: 'l2', mot: 'jornu', ou: 'Dans l’escalier,<br>Via Indipendenza', de: 'Giuseppa', l: [
    ['Francesco, u me {nomu} è Giuseppa.', 'Francesco, mon {nomu:nom} est Giuseppa.'],
    ['Ogni {jornu} passu di sta {strata}, davanti a {tia}.', 'Chaque {jornu:jour} je passe par cette {strata:rue}, devant {tia:toi}.'],
    ['A me {matri} ci dicu: « Vaiu a accattari u {pani}. »', 'À ma {matri:mère}, je dis : « Je vais acheter le {pani:pain}. »']],
    c: PLUME('<path d="M42 40a18 18 0 0 1 36 0M60 14V6M42 20l-5-7M78 20l5-7M34 31l-8-4M86 31l8-4"/><path d="M8 58h22v-6h20v-6h20v-6h20v-6h22"/>') },
  { id: 'l3', mot: 'amuri', ou: 'Sur la petite place, en bas de Via Roma', de: 'Francesco', l: [
    ['Giuseppa, a {luci} d’a to {casa} s’astuta tardu.', 'Giuseppa, la {luci:lumière} de ta {casa:maison} s’éteint tard.'],
    ['Iu restu ddrà sutta, cu na {chiavi} ca un grapi nenti.', 'Moi, je reste en bas, avec une {chiavi:clé} qui n’ouvre rien.'],
    ['L’{amuri} è {duci}, ma un fa dòrmiri u {cori}.', 'L’{amuri:amour} est {duci:doux}, mais il empêche le {cori:cœur} de dormir.']],
    c: PLUME('<path d="M34 60V10h52v50M50 22h20v26H50zM60 22v26M50 35h20M44 22v26M76 22v26M42 50h36M46 50v7M54 50v7M62 50v7M70 50v7M96 14q8 2 6 10-9-1-6-10M22 60h76"/>') },
  // La suite, cachée dans les pierres de la Vallée (lot 3)
  { id: 'l4', valli: true, mot: 'ventu', ou: 'Derrière l’autel<br>du temple de Junon', de: 'Giuseppa', l: [
    ['Francesco, u {ventu} mi purtà i to paroli.', 'Francesco, le {ventu:vent} m’a apporté tes mots.'],
    ['Duminica vegnu a la Valli, cu me {matri}.', 'Dimanche, je viens à la Vallée, avec ma {matri:mère}.'],
    ['Portami un {hiuri}. E un diri nenti a nuddru!', 'Apporte-moi une {hiuri:fleur}. Et ne dis rien à personne !']],
    c: PLUME('<path d="M8 22h44q11 0 11-8t-9-7-7 7M8 32h70q12 0 12-9t-10-7-6 8M8 42h52q10 0 10 8t-9 7-6-6"/><path d="M92 40l10-5 4 9-10 4zM101 20l8-6 5 8-8 5z" stroke-width="1.6"/>') },
  { id: 'l5', valli: true, mot: 'luna', ou: 'Au pied de la muraille,<br>près des niches', de: 'Francesco', l: [
    ['Giuseppa, sta {notti} a {luna} havi a to {vuci}.', 'Giuseppa, cette {notti:nuit}, la {luna:lune} a ta {vuci:voix}.'],
    ['Caminu finu a la Valli, sutta na {stiddra} sula.', 'Je marche jusqu’à la Vallée, sous une seule {stiddra:étoile}.'],
    ['Quannu nesci u {suli}, stu {hiuri} è pi {tia}.', 'Quand le {suli:soleil} se lèvera, cette {hiuri:fleur} sera pour {tia:toi}.']],
    c: PLUME('<path d="M66 6a22 22 0 1 0 14 34A18 18 0 0 1 66 6zM94 12v8M90 16h8M30 14v6M27 17h6"/><path d="M8 58q20-12 38-6t34-2 32 4"/>') },
  { id: 'l6', valli: true, mot: 'terra', ou: 'Derrière les colonnes<br>du temple d’Hercule', de: 'Giuseppa', l: [
    ['Ti vitti, darreri a na {petra}: taliavi n {terra}.', 'Je t’ai vu, derrière une {petra:pierre} : tu regardais par {terra:terre}.'],
    ['Hai l’{occhi} comu u {mari}, e un mi dici nenti.', 'Tu as des {occhi:yeux} comme la {mari:mer}, et tu ne me dis rien.'],
    ['Sentu un {cori} ca batti forti. È u me!', 'J’entends un {cori:cœur} qui bat fort. C’est le mien !']],
    c: PLUME('<path d="M10 52h100M20 52q4-12 16-12t14 12M62 52l4-9h20l6 9M30 58h10M58 59h14M84 58h8"/><path d="M72 43q-6-14 2-26M74 17q-8 0-10-7 8-1 10 7zM74 24q8 0 11-6-8-2-11 6z"/>') },
  { id: 'l7', valli: true, mot: 'porta', ou: 'Sous les quatre colonnes<br>du dernier temple', de: 'Francesco', l: [
    ['Giuseppa, un sacciu parrari. Sacciu scrìviri.', 'Giuseppa, je ne sais pas parler. Je sais écrire.'],
    ['Dumani t’{aspettu} sutta l’{arvulu}, supra a {petra}.', 'Demain, je t’{aspettu:attends} sous l’{arvulu:arbre}, sur la {petra:pierre}.'],
    ['E sta {chiavi} ora grapi na {porta}: a nostra.', 'Et cette {chiavi:clé} ouvre maintenant une {porta:porte} : la nôtre.']],
    c: PLUME('<path d="M44 60V22a16 16 0 0 1 32 0v38M38 60h44M60 8v52M54 38h1M66 38h1"/><path d="M92 44a5 5 0 1 1 6 5v11M98 55h5M98 60h4" stroke-width="1.7"/>') },
];
// Les cinq carreaux gagnés dans la Vallée, un par adversaire ; au milieu, l'olivier de Zu Ninu
const MOTIF = {
  carmela: '<g fill="#e2503f"><circle cx="50" cy="29" r="12"/><circle cx="69" cy="43" r="12"/><circle cx="62" cy="65" r="12"/><circle cx="38" cy="65" r="12"/><circle cx="31" cy="43" r="12"/></g><circle cx="50" cy="50" r="9" fill="#1f4fa8"/>',
  calo: '<path d="M38 44Q22 34 27 16q3 14 17 20M62 44q16-10 11-28-3 14-17 20" fill="#e2503f"/><path d="M34 42q16-10 32 0l-5 28q-11 14-22 0z" fill="#1f4fa8"/><path d="M34 44l-13 3 12 7zM66 44l13 3-12 7z" fill="#1f4fa8"/><circle cx="43" cy="53" r="3" fill="#fff3df"/><circle cx="57" cy="53" r="3" fill="#fff3df"/>',
  tanu: '<path d="M16 50q24-28 50 0-26 28-50 0z" fill="#1f4fa8"/><path d="M62 50l22-16v32z" fill="#e2503f"/><circle cx="31" cy="46" r="4" fill="#fff3df"/><path d="M42 38q6 12 0 24" stroke="#fff3df" stroke-width="3.5" fill="none"/>',
  ciccina: '<path d="M22 26h56v9H22zM28 76h44v7H28zM30 38h40v5H30z" fill="#1f4fa8"/><path d="M33 45h8v29h-8zM46 45h8v29h-8zM59 45h8v29h-8z" fill="#1f4fa8"/><path d="M50 10l26 13H24z" fill="#e2503f"/>',
  pippinu: '<path d="M33 48h34L50 86z" fill="#1f4fa8"/><circle cx="40" cy="38" r="12" fill="#e2503f"/><circle cx="60" cy="38" r="12" fill="#e2503f"/><circle cx="50" cy="24" r="12" fill="#e2503f"/>',
  ninu: '<path d="M46 86q4-20-4-34l8 8 8-10q-6 18-2 36z" fill="#1f4fa8"/><g fill="#1f4fa8"><circle cx="34" cy="38" r="15"/><circle cx="66" cy="38" r="15"/><circle cx="50" cy="26" r="16"/></g><g fill="#e2503f"><circle cx="36" cy="38" r="4"/><circle cx="52" cy="24" r="4"/><circle cx="66" cy="40" r="4"/></g>' };
export const CINQ = ['carmela', 'calo', 'tanu', 'ciccina', 'pippinu'];
const COINS = '<g fill="none" stroke="#1f4fa8" stroke-width="3"><path d="M4 22A18 18 0 0 0 22 4M78 4a18 18 0 0 0 18 18M96 78a18 18 0 0 0-18 18M22 96A18 18 0 0 0 4 78"/></g>';
export const carreau = (id, eu, neuf) => `<div class="maio ${eu ? 'eu' : ''} ${neuf ? 'nf' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="7" fill="${eu ? '#fff3df' : 'rgba(255,243,223,.12)'}" stroke="#1f4fa8" stroke-width="3"/>${eu ? COINS + MOTIF[id] : '<text x="50" y="66" text-anchor="middle" font-family="Lilita One" font-size="46" fill="rgba(255,243,223,.5)">?</text>'}</svg></div>`;
export const NOMS5 = { carmela: 'Carmela', calo: 'Calò', tanu: 'Don Tanu', ciccina: 'Ciccina', pippinu: 'Pippinu' };
export const cinqHTML = (won, neuf) => `<div class="cinq">${CINQ.map(k => `<div>${carreau(k, won[k], k === neuf)}<small>${NOMS5[k]}</small></div>`).join('')}</div>`;
export const motsDe = L => [...new Set(L.l.flatMap(([a]) => [...a.matchAll(/\{(\w+)/g)].map(m => m[1])))], lue = (L, st) => motsDe(L).every(k => st[k]);
// Une ligne sicilienne et sa ligne française : un mot inconnu reste une tache d'encre dans la traduction
const ligne = ([a, b], st, nv, muet) => `<p lang="scn">${a.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, t) => `<span class="${st[k] ? 'su' : ''}">${t || W[k][0]}</span>`)}</p>${muet ? '' : `<p class="f">${b.replace(/\{(\w+):([^}]+)\}/g, (_, k, t) => st[k] ? `<span class="${nv.includes(k) ? 'nv' : 'su'}"${nv.includes(k) ? ` style="animation-delay:${.4 + nv.indexOf(k) * .3}s"` : ''}>${t}</span>` : '<span class="tr"></span>')}</p>`}`;
export const lettreHTML = (L, st, nv = []) => `<div class="cahier lettre1">${L.l.map(q => ligne(q.map(t => t.replace(/ ([!?:;»])/g, '\u00a0$1')), st, nv)).join('')}<div class="pied sign">${L.c}<span lang="scn">${L.de}</span></div></div>`;
export const envolee = L => `<div class="cahier vide"><p>Cette page s’est envolée.</p><p class="f">Cherche ce qui brille.<br><b>${L.ou}</b></p></div>`;
// La liste des mots appris : le français reste caché tant qu'on n'a pas entendu le mot
export const lexique = st => `<div class="cahier lexique"><p class="tl" lang="scn">I me paroli</p><div class="lx">${K.map(k => `<div class="${st[k] ? '' : 'non'}"><b lang="scn">${st[k] ? W[k][0] : '· · ·'}</b><span>${st[k] ? W[k][1] : ''}</span></div>`).join('')}</div></div>`;
// st : mots connus ; nv : mots tout neufs ; muet : la page avant la radio, sans aucune traduction
export const page = (st, nv = [], muet = false) => '<div class="cahier">' + POEM.map(q => ligne(q, st, nv, muet)).join('') + `<div class="pied">${TEMPLE}<span lang="scn">Girgenti</span></div></div>`;
// Coupe de la bouche. À gauche les lèvres et les dents. Langue du « d » français (pointe contre les dents) ou du « ddr » (pointe recourbée vers le palais)
const coupe = (langue, x, y, dit, c) => `<svg class="bouche" viewBox="0 0 300 190" role="img" aria-label="${dit}"><path d="M40 0H300V190H262Q262 120 246 96Q222 40 156 34Q112 32 92 56L82 64H58Q34 60 30 44Q38 20 40 0Z" fill="#f3b79b"/><path d="M58 64h24l-7 31q-5 6-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="M36 142q6-16 22-14h26l40 34v28H50q-20-20-14-48z" fill="#f3b79b"/><path d="M60 130h22l-6-22q-5-5-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="${langue}" fill="#e2503f" stroke="#a93222" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${c}" stroke-width="6"/><g font-family="Baloo 2" font-weight="800" font-size="19" fill="#7c3b22"><text x="176" y="23" text-anchor="middle">palais</text><text x="196" y="160" text-anchor="middle" fill="#fff3df">langue</text><text x="4" y="100">dents</text></g></svg>`;
export const BOUCHE = coupe('M250 190Q250 104 204 92Q168 86 146 100Q132 106 131 84Q132 66 124 51Q117 41 109 52Q100 84 104 112Q110 146 134 190Z', 118, 45, 'La pointe de la langue est recourbée vers le palais', '#1f4fa8');
export const BOUCHE_D = coupe('M250 190Q250 112 204 100Q164 92 128 82Q104 74 92 80Q84 88 94 100Q116 122 134 190Z', 88, 86, 'La pointe de la langue touche les dents', '#a5422f');
// Ce que l'oreille accepte pour chaque mot (écrit « comme on l'entend »), et les cousins italiens à ne pas confondre
export const FORMES = { suli: 'suli zuli', mari: 'mari', hiuri: 'hiuri xuri churi curi chiuri shuri iuri ciuri sciuri', arvulu: 'arvulu', tia: 'tia tija', occhi: 'occhi oki okki ochi', pensu: 'pensu penzu', aspettu: 'aspettu aspetu', beddru: 'beddru bedru beddu bedu beddhu', matri: 'matri machi matci matshi maci mattri', stiddra: 'stiddra stidra stidda stida', petra: 'petra pecha petca petsha peca pettra', casa: 'casa caza kasa', chiavi: 'chiavi kiavi ciavi', acqua: 'acqua akua aqua acua', cori: 'cori kori', manu: 'manu', nomu: 'nomu', strata: 'strata shtrata', pani: 'pani', luci: 'luci lushi luchi', duci: 'duci dushi duchi', jornu: 'jornu iornu yornu giornu', amuri: 'amuri', ventu: 'ventu', crapa: 'crapa krapa', porta: 'porta', celu: 'celu chelu shelu', luna: 'luna', notti: 'notti noti', terra: 'terra', aliva: 'aliva oliva auliva', vuci: 'vuci vushi vuchi', focu: 'focu foku', figliu: 'figliu filiu fiyu figghiu' };
export const ITALIEN = { suli: 'sole', mari: 'mare', hiuri: 'fiore fiori', arvulu: 'albero', occhi: 'occhio okio', beddru: 'bello', matri: 'madre', stiddra: 'stella', petra: 'pietra', chiavi: 'chiave', cori: 'cuore', manu: 'mano mani', nomu: 'nome', strata: 'strada', pani: 'pane', luci: 'luce', duci: 'dolce', jornu: 'giorno', amuri: 'amore', ventu: 'vento', crapa: 'capra', celu: 'cielo', notti: 'notte', vuci: 'voce', focu: 'fuoco', figliu: 'figlio' };
export const simple = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
// Le mot écrit au clavier est-il bon ? Une petite faute passe, sauf si elle donne un autre mot ou change la fin d'un verbe
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
export const nz = s => simple(s).replace(/(.)\1+/g, '$1');
export const okay = (s, k) => { const x = nz(s), w = nz(W[k][0]); if (!x || (ITALIEN[k] || '').split(' ').map(nz).includes(x)) return false; /* l'italien n'est pas du sicilien */ if (x === w || (W[k][5] || []).map(nz).includes(x)) return true; if (W[k][4].map(nz).includes(x) || K.some(o => o !== k && nz(W[o][0]) === x) || x.at(-1) !== w.at(-1)) return false; return w.length >= 5 && lev(x, w) <= 1; };
