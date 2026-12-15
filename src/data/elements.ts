export type ElementCategory =
  | 'alkali metal'
  | 'alkaline earth metal'
  | 'transition metal'
  | 'post-transition metal'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble gas'
  | 'lanthanide'
  | 'actinide';

export type ElementRecord = {
  atomicNumber: number;
  symbol: string;
  name: string;
  atomicMass: string;
  group: number | null;
  period: number;
  category: ElementCategory;
  electronConfiguration: string;
  electronegativity?: string;
  oxidationStates?: string;
  meltingPoint?: string;
  boilingPoint?: string;
  density?: string;
  discovery?: string;
  atomicRadius?: string;
  ionizationEnergy?: string;
  electronAffinity?: string;
  standardState?: string;
  yearDiscovered?: string;
  source?: 'PubChem' | 'local reference';
};

const names = [
  'Hydrogen','Helium','Lithium','Beryllium','Boron','Carbon','Nitrogen','Oxygen','Fluorine','Neon',
  'Sodium','Magnesium','Aluminium','Silicon','Phosphorus','Sulfur','Chlorine','Argon','Potassium','Calcium',
  'Scandium','Titanium','Vanadium','Chromium','Manganese','Iron','Cobalt','Nickel','Copper','Zinc',
  'Gallium','Germanium','Arsenic','Selenium','Bromine','Krypton','Rubidium','Strontium','Yttrium','Zirconium',
  'Niobium','Molybdenum','Technetium','Ruthenium','Rhodium','Palladium','Silver','Cadmium','Indium','Tin',
  'Antimony','Tellurium','Iodine','Xenon','Caesium','Barium','Lanthanum','Cerium','Praseodymium','Neodymium',
  'Promethium','Samarium','Europium','Gadolinium','Terbium','Dysprosium','Holmium','Erbium','Thulium','Ytterbium',
  'Lutetium','Hafnium','Tantalum','Tungsten','Rhenium','Osmium','Iridium','Platinum','Gold','Mercury',
  'Thallium','Lead','Bismuth','Polonium','Astatine','Radon','Francium','Radium','Actinium','Thorium',
  'Protactinium','Uranium','Neptunium','Plutonium','Americium','Curium','Berkelium','Californium','Einsteinium','Fermium',
  'Mendelevium','Nobelium','Lawrencium','Rutherfordium','Dubnium','Seaborgium','Bohrium','Hassium','Meitnerium','Darmstadtium',
  'Roentgenium','Copernicium','Nihonium','Flerovium','Moscovium','Livermorium','Tennessine','Oganesson'
];

const symbols = [
  'H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr','Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe','Cs','Ba','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','W','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','U','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og'
];

const masses = [
  '1.008','4.0026','6.94','9.0122','10.81','12.011','14.007','15.999','18.998','20.180','22.990','24.305','26.982','28.085','30.974','32.06','35.45','39.948','39.098','40.078','44.956','47.867','50.942','51.996','54.938','55.845','58.933','58.693','63.546','65.38','69.723','72.630','74.922','78.971','79.904','83.798','85.468','87.62','88.906','91.224','92.906','95.95','[98]','101.07','102.91','106.42','107.87','112.41','114.82','118.71','121.76','127.60','126.90','131.29','132.91','137.33','138.91','140.12','140.91','144.24','[145]','150.36','151.96','157.25','158.93','162.50','164.93','167.26','168.93','173.05','174.97','178.49','180.95','183.84','186.21','190.23','192.22','195.08','196.97','200.59','204.38','207.2','208.98','[209]','[210]','[222]','[223]','[226]','[227]','232.04','231.04','238.03','[237]','[244]','[243]','[247]','[247]','[251]','[252]','[257]','[258]','[259]','[266]','[267]','[268]','[269]','[270]','[269]','[270]','[270]','[278]','[281]','[282]','[285]','[286]','[289]','[290]','[293]','[294]','[294]'
];

const groups: Array<number | null> = [1,18,1,2,13,14,15,16,17,18,1,2,13,14,15,16,17,18,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,1,2,3,null,null,null,null,null,null,null,null,null,null,null,null,null,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,1,2,3,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null];

const periods = [1,1,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7];

const category: Record<number, ElementCategory> = {
  1:'nonmetal',2:'noble gas',3:'alkali metal',4:'alkaline earth metal',5:'metalloid',6:'nonmetal',7:'nonmetal',8:'nonmetal',9:'halogen',10:'noble gas',11:'alkali metal',12:'alkaline earth metal',13:'post-transition metal',14:'metalloid',15:'nonmetal',16:'nonmetal',17:'halogen',18:'noble gas',19:'alkali metal',20:'alkaline earth metal',21:'transition metal',22:'transition metal',23:'transition metal',24:'transition metal',25:'transition metal',26:'transition metal',27:'transition metal',28:'transition metal',29:'transition metal',30:'transition metal',31:'post-transition metal',32:'metalloid',33:'metalloid',34:'nonmetal',35:'halogen',36:'noble gas',37:'alkali metal',38:'alkaline earth metal',39:'transition metal',40:'transition metal',41:'transition metal',42:'transition metal',43:'transition metal',44:'transition metal',45:'transition metal',46:'transition metal',47:'transition metal',48:'transition metal',49:'post-transition metal',50:'post-transition metal',51:'metalloid',52:'metalloid',53:'halogen',54:'noble gas',55:'alkali metal',56:'alkaline earth metal',57:'lanthanide',58:'lanthanide',59:'lanthanide',60:'lanthanide',61:'lanthanide',62:'lanthanide',63:'lanthanide',64:'lanthanide',65:'lanthanide',66:'lanthanide',67:'lanthanide',68:'lanthanide',69:'lanthanide',70:'lanthanide',71:'lanthanide',72:'transition metal',73:'transition metal',74:'transition metal',75:'transition metal',76:'transition metal',77:'transition metal',78:'transition metal',79:'transition metal',80:'transition metal',81:'post-transition metal',82:'post-transition metal',83:'post-transition metal',84:'post-transition metal',85:'halogen',86:'noble gas',87:'alkali metal',88:'alkaline earth metal',89:'actinide',90:'actinide',91:'actinide',92:'actinide',93:'actinide',94:'actinide',95:'actinide',96:'actinide',97:'actinide',98:'actinide',99:'actinide',100:'actinide',101:'actinide',102:'actinide',103:'actinide',104:'transition metal',105:'transition metal',106:'transition metal',107:'transition metal',108:'transition metal',109:'transition metal',110:'transition metal',111:'transition metal',112:'transition metal',113:'post-transition metal',114:'post-transition metal',115:'post-transition metal',116:'post-transition metal',117:'halogen',118:'noble gas'
};

const configurations: Record<string, string> = {
  H:'1s¹', He:'1s²', Li:'[He] 2s¹', Be:'[He] 2s²', B:'[He] 2s² 2p¹', C:'[He] 2s² 2p²', N:'[He] 2s² 2p³', O:'[He] 2s² 2p⁴', F:'[He] 2s² 2p⁵', Ne:'[He] 2s² 2p⁶',
  Na:'[Ne] 3s¹', Mg:'[Ne] 3s²', Al:'[Ne] 3s² 3p¹', Si:'[Ne] 3s² 3p²', P:'[Ne] 3s² 3p³', S:'[Ne] 3s² 3p⁴', Cl:'[Ne] 3s² 3p⁵', Ar:'[Ne] 3s² 3p⁶',
  K:'[Ar] 4s¹', Ca:'[Ar] 4s²', Fe:'[Ar] 3d⁶ 4s²', Cu:'[Ar] 3d¹⁰ 4s¹', Zn:'[Ar] 3d¹⁰ 4s²', Br:'[Ar] 3d¹⁰ 4s² 4p⁵', I:'[Kr] 4d¹⁰ 5s² 5p⁵', Xe:'[Kr] 4d¹⁰ 5s² 5p⁶'
};

const oxidation: Record<string, string> = { H:'−1, +1', C:'−4, +2, +4', N:'−3, +3, +5', O:'−2', F:'−1', Na:'+1', Mg:'+2', Al:'+3', Si:'−4, +4', P:'−3, +3, +5', S:'−2, +4, +6', Cl:'−1, +1, +3, +5, +7', K:'+1', Ca:'+2', Fe:'+2, +3', Cu:'+1, +2', Zn:'+2', Br:'−1, +1, +5', I:'−1, +1, +5, +7' };
const en: Record<string, string> = { H:'2.20', C:'2.55', N:'3.04', O:'3.44', F:'3.98', Na:'0.93', Mg:'1.31', Al:'1.61', Si:'1.90', P:'2.19', S:'2.58', Cl:'3.16', K:'0.82', Ca:'1.00', Fe:'1.83', Cu:'1.90', Zn:'1.65', Br:'2.96', I:'2.66' };
const knownNames = new Set(['Mendeleev','Rutherford','Curie','Seaborg','Fermi','Oganessian']);

export const elements: ElementRecord[] = symbols.map((symbol, index) => ({
  atomicNumber: index + 1,
  symbol,
  name: names[index],
  atomicMass: masses[index] ?? '—',
  group: groups[index] ?? null,
  period: periods[index] ?? (index < 2 ? 1 : index < 10 ? 2 : index < 18 ? 3 : index < 36 ? 4 : index < 54 ? 5 : index < 86 ? 6 : 7),
  category: category[index + 1],
  electronConfiguration: configurations[symbol] ?? 'Not available in local reference table',
  electronegativity: en[symbol],
  oxidationStates: oxidation[symbol],
  meltingPoint: ['H','He','C','O','Fe','Cu','W','Hg'].includes(symbol) ? ({ H:'−259.16 °C', He:'−272.20 °C', C:'3550 °C', O:'−218.79 °C', Fe:'1538 °C', Cu:'1084.62 °C', W:'3422 °C', Hg:'−38.83 °C' } as Record<string,string>)[symbol] : undefined,
  boilingPoint: ['H','He','C','O','Fe','Cu','W','Hg'].includes(symbol) ? ({ H:'−252.87 °C', He:'−268.93 °C', C:'4027 °C', O:'−182.95 °C', Fe:'2862 °C', Cu:'2562 °C', W:'5555 °C', Hg:'356.73 °C' } as Record<string,string>)[symbol] : undefined,
  density: ['H','C','O','Fe','Cu','W','Hg'].includes(symbol) ? ({ H:'0.0899 g/L', C:'2.267 g/cm³', O:'1.429 g/L', Fe:'7.874 g/cm³', Cu:'8.96 g/cm³', W:'19.25 g/cm³', Hg:'13.534 g/cm³' } as Record<string,string>)[symbol] : undefined,
  discovery: index < 12 ? 'Known since antiquity or prehistory' : knownNames.has(names[index]) ? 'Named for a notable scientist' : undefined
}));

export const elementBySymbol = Object.fromEntries(elements.map((element) => [element.symbol, element]));
export const elementByAtomicNumber = Object.fromEntries(elements.map((element) => [element.atomicNumber, element]));
export const elementCategories = Array.from(new Set(elements.map((element) => element.category)));

export function elementMatches(element: ElementRecord, query: string) {
  const normalized = query.trim().toLowerCase();
  return !normalized || element.name.toLowerCase().includes(normalized) || element.symbol.toLowerCase() === normalized || String(element.atomicNumber) === normalized;
}
