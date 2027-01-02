// U Vocabbulariu, la collection des mots : ce qui ne dépend d'aucune langue. Les textes (clés voc.…) sont dans testi/fr.js et scn/agrigentu.js.
// di : qui apprend le mot au joueur (le jeu peut le remplacer par E.qui[mot]). lo : lieu. da : langues traversées, de la plus ancienne à la plus proche.
// cu : qui dit la phrase de la fiche ; l : elle vient d'une lettre ; inv : même forme au féminin.
// lv : sicuru (sûr), prubbabbili (probable), ncertu (incertain). src : sources lues le 1er janvier 2027.
const Tr = p => ['treccani', `https://www.treccani.it/vocabolario/${p}/`], K = p => ['wikt', `https://en.wiktionary.org/wiki/${p}`];
export const PAROLI = {
  // Aragona, dans l'ordre où l'on rencontre les mots
  casa: { lo: 'raona', di: 'vicenza', cu: 'vicenza', da: [['la', 'casa']], lv: 'sicuru', src: [Tr('casa'), K('casa')] },
  chiavi: { lo: 'raona', di: 'vicenza', cu: 'vicenza', da: [['la', 'clavis']], lv: 'sicuru', src: [Tr('chiave'), K('chiavi')] },
  tia: { lo: 'raona', di: 'gino', cu: 'gino', da: [['la', 'te, tibi']], lv: 'prubbabbili', src: [['sornicola', 'http://wpage.unina.it/sornicol/Articoli/DecomposizioniRicomposizioniDiSistemi.pdf']] },
  acqua: { lo: 'raona', di: 'pe', cu: 'cicciu', da: [['la', 'aqua']], lv: 'sicuru', src: [Tr('acqua'), K('acqua')] },
  matri: { lo: 'raona', di: 'pe', cu: 'pe', da: [['la', 'mater']], lv: 'sicuru', src: [Tr('madre'), K('matri')] },
  pensu: { lo: 'raona', di: 'pe', cu: 'cicciu', da: [['la', 'pensare']], lv: 'prubbabbili', src: [Tr('pensare'), ['academie', 'https://dictionnaire-academie.fr/article/A9P1375']] },
  cori: { lo: 'raona', di: 'angilu', cu: 'angilu', da: [['la', 'cor']], lv: 'sicuru', src: [Tr('cuore'), K('cori')] },
  manu: { lo: 'raona', di: 'l_gerlandu', cu: 'pe', da: [['la', 'manus']], lv: 'sicuru', src: [Tr('mano'), K('manu')] },
  nomu: { lo: 'raona', di: 'nzulu', cu: 'nzulu', da: [['la', 'nomen']], lv: 'sicuru', src: [Tr('nome'), K('nomu')] },
  strata: { lo: 'raona', di: 'carmelina', cu: 'carmelina', da: [['la', '(via) strata']], lv: 'sicuru', src: [Tr('strada'), K('strata')] },
  pani: { lo: 'raona', di: 'pippina', cu: 'carmelina', da: [['la', 'panis']], lv: 'sicuru', src: [Tr('pane1'), K('pani')] },
  duci: { lo: 'raona', di: 'tanina', cu: 'tanina', inv: 1, da: [['la', 'dulcis']], lv: 'sicuru', src: [Tr('dolce1'), K('duci')] },
  luci: { lo: 'raona', di: 'rusalia', cu: 'rusalia', da: [['la', 'lux']], lv: 'sicuru', src: [Tr('luce'), K('luci')] },
  jornu: { lo: 'raona', di: 'l_cuncetta', cu: 'cuncetta', l: 1, da: [['la', 'diurnum']], lv: 'sicuru', src: [Tr('giorno'), K('jornu')] },
  amuri: { lo: 'raona', di: 'l_gerlandu', cu: 'gerlandu', l: 1, da: [['la', 'amor']], lv: 'sicuru', src: [Tr('amore'), K('amuri'), ['cartemromanze', 'https://riviste.unimi.it/index.php/carteromanze/article/download/3508/3680/12682']] },
  suli: { lo: 'raona', di: 'giusy', cu: 'giusy', da: [['la', 'sol']], lv: 'sicuru', src: [Tr('sole'), K('suli')] },
  // La Vallée des Temples
  hiuri: { lo: 'valli', di: 'rosa', cu: 'rosa', da: [['la', 'flos']], lv: 'sicuru', src: [Tr('fiore'), K('ciuri')] },
  beddru: { lo: 'valli', di: 'rosa', cu: 'pe', da: [['la', 'bellus']], lv: 'sicuru', src: [Tr('bello'), K('beḍḍu')] },
  ventu: { lo: 'valli', di: 'l_cuncetta', cu: 'nicuzza', da: [['la', 'ventus']], lv: 'sicuru', src: [Tr('vento'), K('ventu')] },
  stiddra: { lo: 'valli', di: 'turiddu', cu: 'angilu', da: [['la', 'stella']], lv: 'sicuru', src: [Tr('stella1'), K('stiḍḍa')] },
  mari: { lo: 'valli', di: 'nicuzza', cu: 'tanu', da: [['la', 'mare']], lv: 'sicuru', src: [Tr('mare'), K('mari')] },
  crapa: { lo: 'valli', di: 'calo', cu: 'calo', da: [['la', 'capra']], lv: 'sicuru', src: [Tr('capra'), K('crapa')] },
  celu: { lo: 'valli', di: 'nicuzza', cu: 'nicuzza', da: [['la', 'caelum']], lv: 'sicuru', src: [Tr('cielo'), K('celu')] },
  vuci: { lo: 'valli', di: 'pitrinu', cu: 'pitrinu', da: [['la', 'vox']], lv: 'sicuru', src: [Tr('voce'), K('vuci')] },
  occhi: { lo: 'valli', di: 'tanu', cu: 'tanu', da: [['la', 'oculus']], lv: 'sicuru', src: [Tr('occhio'), K('occhiu')] },
  luna: { lo: 'valli', di: 'l_gerlandu', cu: 'gerlandu', l: 1, da: [['la', 'luna']], lv: 'sicuru', src: [Tr('luna'), K('luna')] },
  terra: { lo: 'valli', di: 'vastianu', cu: 'vastianu', da: [['la', 'terra']], lv: 'sicuru', src: [Tr('terra'), K('terra')] },
  petra: { lo: 'valli', di: 'rusidda', cu: 'rusidda', da: [['grc', 'pétra'], ['la', 'petra']], lv: 'sicuru', src: [Tr('pietra'), K('petra')] },
  notti: { lo: 'valli', di: 'ciccina', cu: 'ninu', da: [['la', 'nox']], lv: 'sicuru', src: [Tr('notte'), K('notti')] },
  aspettu: { lo: 'valli', di: 'lucas', cu: 'lucas', da: [['la', 'exspectare']], lv: 'prubbabbili', src: [Tr('aspettare')] },
  aliva: { lo: 'valli', di: 'mena', cu: 'mena', da: [['grc', 'elaía'], ['la', 'oliva']], lv: 'sicuru', src: [Tr('oliva'), K('aliva')] },
  figliu: { lo: 'valli', di: 'mena', cu: 'mena', da: [['la', 'filius']], lv: 'sicuru', src: [Tr('figlio'), K('figghiu')] },
  focu: { lo: 'valli', di: 'pippinu', cu: 'pippinu', da: [['la', 'focus']], lv: 'sicuru', src: [Tr('fuoco'), K('focu')] },
  porta: { lo: 'valli', di: 'l_gerlandu', cu: 'gerlandu', l: 1, da: [['la', 'porta']], lv: 'sicuru', src: [Tr('porta1'), K('porta')] },
  arvulu: { lo: 'valli', di: 'mena', cu: 'mena', da: [['la', 'arbor']], lv: 'prubbabbili', src: [['derom', 'https://perso.atilf.fr/ebuchi/wp-content/uploads/sites/7/2020/12/DERom-1-Gouvert.pdf'], K('àrbulu'), K('àrvulu')] },
};
// Mots croisés dans une phrase, qui n'ont pas (encore) leur fiche : on touche le mot souligné pour lire son origine
export const VICINI = {
  talia: { da: [['ar', 'tali’a'], ['ca', 'talaiar']], lv: 'prubbabbili', src: [['migranti', 'https://core.ac.uk/download/53301219.pdf'], ['cademia', 'https://cademiasiciliana.org/blog/siciliano-e-sanscrito-2/?lang=it']] },
  travagliari: { da: [['la', 'tripalium'], ['fro', 'travailler']], lv: 'prubbabbili', src: [Tr('travagliare'), K('travagghiari')] },
};
export const LOCHI = ['raona', 'valli'], CHIAVI = Object.keys(PAROLI);
export const NOTE = ['beddru', 'stiddra', 'petra', 'arvulu']; // une remarque sur les formes d'ailleurs (voc.….v)
