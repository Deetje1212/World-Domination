// Vaste wereldgegevens: landen, blokken, rivaliteiten, legers. Cijfers zijn speelbare schattingen.
const LANDEN = require('./landen.json');

const BLOKKEN = {
  NAVO: 'USA CAN GBR FRA DEU ITA ESP PRT BEL NLD LUX DNK NOR ISL GRC TUR POL CZE HUN SVK SVN ROU BGR HRV ALB MNE MKD EST LVA LTU FIN SWE',
  EU: 'FRA DEU ITA ESP PRT BEL NLD LUX DNK GRC POL CZE HUN SVK SVN ROU BGR HRV EST LVA LTU FIN SWE IRL AUT MLT CYP',
  CSTO: 'RUS BLR KAZ KGZ TJK',
  BRICS: 'BRA RUS IND CHN ZAF EGY ETH IRN ARE IDN',
  ASEAN: 'IDN MYS PHL SGP THA BRN VNM LAO MMR KHM TLS',
  'Arabische Liga': 'DZA BHR COM DJI EGY IRQ JOR KWT LBN LBY MRT MAR OMN PSX QAT SAU SOM SDN SYR TUN ARE YEM',
};
for (const k in BLOKKEN) BLOKKEN[k] = new Set(BLOKKEN[k].split(' '));

const BONDEN = 'USA-JPN USA-KOR USA-PHL USA-AUS AUS-NZL CHN-PRK RUS-PRK AZE-TUR SAU-PAK USA-ISR'.split(' ').map(x => x.split('-'));

const RIVALEN = { 'RUS-UKR': -90, 'USA-RUS': -45, 'USA-IRN': -75, 'USA-PRK': -80, 'USA-CHN': -30, 'CHN-TWN': -70, 'KOR-PRK': -80, 'ISR-IRN': -95,
  'IND-PAK': -70, 'ARM-AZE': -60, 'GRC-TUR': -20, 'MAR-DZA': -50, 'ETH-ERI': -50, 'SRB-KOS': -75, 'ISR-PSX': -85, 'ISR-LBN': -60, 'ISR-SYR': -55,
  'JPN-PRK': -70, 'SAU-IRN': -40, 'USA-VEN': -45, 'USA-CUB': -55, 'CHN-IND': -30, 'CHN-JPN': -30, 'CHN-PHL': -40, 'RUS-GBR': -60, 'RUS-POL': -60,
  'RUS-GEO': -45, 'RUS-MDA': -45, 'BLR-LTU': -45, 'BLR-POL': -45, 'BLR-UKR': -50, 'EGY-ETH': -40, 'COD-RWA': -65, 'SDN-SDS': -35, 'AFG-PAK': -45,
  'VEN-GUY': -55, 'GBR-ARG': -20, 'CYP-TUR': -55, 'SOM-ETH': -30, 'DZA-MLI': -30, 'THA-KHM': -45, 'SAU-YEM': -35, 'BOL-CHL': -20, 'TUR-SYR': -15,
  'TUR-ARM': -45, 'NIC-CRI': -25, 'SRB-HRV': -20, 'IRQ-IRN': 5, 'RUS-CHN': 35, 'RUS-IRN': 35, 'CUB-VEN': 45, 'USA-GBR': 60, 'BEL-NLD': 70, 'BEL-LUX': 75 };

// actieve troepen, in duizenden
const LEGER = { CHN: 2000, IND: 1450, USA: 1320, PRK: 1200, RUS: 1300, PAK: 650, UKR: 800, IRN: 600, VNM: 450, KOR: 500, EGY: 440, TUR: 400, IDN: 400,
  MMR: 200, BRA: 370, THA: 360, LKA: 250, MEX: 280, JPN: 245, COL: 260, SAU: 250, FRA: 200, POL: 215, DEU: 182, ITA: 165, GBR: 140, ESP: 120, ISR: 170,
  TWN: 170, GRC: 130, ERI: 150, MAR: 200, DZA: 140, IRQ: 190, SYR: 100, AFG: 150, ETH: 180, BGD: 160, NGA: 150, AZE: 65, ARM: 45, JOR: 100, KHM: 120,
  SDN: 110, SDS: 90, AGO: 105, COD: 135, VEN: 110, PER: 95, PHL: 145, MYS: 113, SGP: 51, AUS: 58, CAN: 63, NLD: 41, BEL: 24, SWE: 25, FIN: 24, NOR: 23,
  DNK: 17, ROU: 70, HUN: 34, CZE: 28, BGR: 37, SRB: 28, BLR: 48, KAZ: 40, UZB: 48, CHL: 68, ARG: 72, CUB: 49, ZAF: 70, ARE: 63, CHE: 20, AUT: 16,
  PRT: 24, YEM: 40, LBN: 60, LBY: 35, RWA: 33, UGA: 45, KEN: 24, TZA: 27, CIV: 27, CMR: 38, TCD: 33, MLI: 21, NER: 33, BFA: 20, KWT: 18, OMN: 42, QAT: 17,
  ISL: 0.2, CRI: 2, PAN: 5, VAT: 0.1, LIE: 0.1, AND: 0.1, MCO: 0.3, SMR: 0.2, KOS: 5, PSX: 15, GEO: 21, MDA: 6, LTU: 23, LVA: 8, EST: 7, IRL: 8 };

const KERN = { USA: 100, RUS: 100, CHN: 70, FRA: 35, GBR: 30, IND: 25, PAK: 25, ISR: 20, PRK: 12 };

const AUTORITAIR = new Set('CHN RUS PRK IRN BLR SAU ARE QAT OMN BHR KWT SYR CUB VEN NIC ERI TKM TJK UZB KAZ AZE AFG MMR LAO VNM KHM EGY DZA SDN SDS TCD CAF GNQ CMR COG RWA BDI UGA ETH DJI SOM YEM LBY MLI BFA NER GIN GAB ZWE SWZ BRN VAT TGO JOR'.split(' '));
const HYBRIDE = new Set('TUR HUN SRB GEO ARM KGZ PAK BGD IRQ LBN MAR TUN NGA KEN TZA AGO MOZ COD CIV MDG SLV GTM HND HTI BOL THA SGP MYS UKR BIH KOS PSX MRT GNB SLE COM MDV PHL'.split(' '));
const FRAGIEL = { SOM: 18, SDS: 18, YEM: 20, SYR: 28, AFG: 28, LBY: 26, CAF: 22, SDN: 20, HTI: 16, COD: 26, MMR: 24, MLI: 30, BFA: 30, NER: 32, TCD: 32, LBN: 32, PSX: 25, VEN: 32, ETH: 36, IRQ: 40, UKR: 52, NGA: 40, PAK: 40, ZWE: 36, BDI: 33, GNB: 36, MOZ: 38, CUB: 38, PRK: 62 };
const INTEL = { USA: 92, RUS: 84, CHN: 86, GBR: 84, ISR: 90, FRA: 76, DEU: 66, IND: 66, IRN: 64, PRK: 62, TUR: 62, PAK: 60, KOR: 66, JPN: 60, AUS: 66, CAN: 64, NLD: 62, POL: 58, UKR: 66, SAU: 52, EGY: 52, BEL: 48 };

const CULTUUR = [
  [new Set('BEL NLD SUR'.split(' ')), ['Marieke','Joris','Liesbeth','Wouter','Hanne','Pieter','Els','Bram'], ['Verhaegen','De Wilde','Claessens','Van Loon','Dierickx','Hoogland','Baert','Terlinden']],
  [new Set('FRA LUX MCO CIV SEN COD COG GAB TGO BEN HTI MDG CMR'.split(' ')), ['Camille','Étienne','Solène','Marcel','Odile','Thierry','Aïcha','Lucien'], ['Delacourt','Marchais','Fontenay','Kouamé','Vasseur','Roussel','Diabaté','Lemoine']],
  [new Set('DEU AUT CHE LIE'.split(' ')), ['Greta','Konrad','Ingrid','Matthias','Ulrike','Dieter','Anneliese','Ruprecht'], ['Falkenrath','Brenner','Kessler','Odenthal','Vogelsang','Hartwig','Steinbach','Lindqvist']],
  [new Set('RUS BLR UKR BGR SRB MKD MNE POL CZE SVK SVN HRV BIH KAZ KGZ LVA LTU EST MDA'.split(' ')), ['Irina','Bogdan','Katja','Milan','Vera','Andrej','Ludmila','Stanislav'], ['Volkonski','Petrak','Horvat','Zielinska','Markov','Dragan','Kovalenko','Sokol']],
  [new Set('ESP PRT ITA ROU SMR VAT AND MLT GRC CYP ALB'.split(' ')), ['Lucia','Marco','Elena','Rui','Sofia','Dario','Ines','Stefano'], ['Ferrante','Almeida','Castellani','Montoya','Ricci','Papadakis','Navarro','Galli']],
  [new Set('DNK NOR SWE FIN ISL'.split(' ')), ['Astrid','Leif','Signe','Henrik','Aino','Magnus','Freja','Jarl'], ['Holmberg','Dahl','Lindgren','Virtanen','Skov','Aasen','Bergstrom','Eklund']],
];
const STREEK = {
  'Latijn': [['Valeria','Rodrigo','Camila','Esteban','Marisol','Joaquín','Renata','Tomás'], ['Quiroga','Salvatierra','Figueroa','Batista','Ibarra','Montenegro','Paredes','Cardoso']],
  'Arabisch': [['Layla','Karim','Nadia','Tariq','Samira','Yusuf','Rania','Hakim'], ['Al-Masri','Haddad','Benali','Al-Rashid','Khoury','Mansour','Zayani','Darwish']],
  'Afrika': [['Amara','Kwame','Thandiwe','Chidi','Zola','Tendai','Nia','Baraka'], ['Okafor','Mensah','Dlamini','Abebe','Mwangi','Diallo','Banda','Osei']],
  'ZAzie': [['Priya','Arjun','Farah','Imran','Meera','Rohan','Ayesha','Vikram'], ['Chaudhry','Rahman','Mehta','Siddiqui','Iyer','Perera','Qureshi','Banerjee']],
  'OAzie': [['Mei','Haruto','Ji-woo','Liang','Sakura','Minh','Lan','Kenji'], ['Tanaka','Zhao','Park','Nguyen','Ishikawa','Lim','Huang','Santoso']],
  'Anglo': [['Eleanor','Marcus','Judith','Calvin','Harriet','Desmond','Fiona','Walter'], ['Ashworth','Callahan','Whitlock','Mercer','Hargrove','Sinclair','Boone','Langley']],
};
function naamPool(iso) {
  for (const [set, v, a] of CULTUUR) if (set.has(iso)) return [v, a];
  const l = LANDEN[iso], s = l.sub;
  if (/South America|Central America|Caribbean/.test(s) || iso === 'MEX') return STREEK.Latijn;
  if (/Western Asia|Northern Africa/.test(s)) return STREEK.Arabisch;
  if (l.cont === 'Africa') return STREEK.Afrika;
  if (/Southern Asia|Central Asia/.test(s)) return STREEK.ZAzie;
  if (/Eastern Asia/.test(s)) return STREEK.OAzie;
  return STREEK.Anglo;
}
module.exports = { LANDEN, BLOKKEN, BONDEN, RIVALEN, LEGER, KERN, AUTORITAIR, HYBRIDE, FRAGIEL, INTEL, naamPool };
