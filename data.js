/* Statické údaje – plodiny, okná výsevu/výsadby (Považie, 220–300 m n. m.), mesačné práce, fenológia.
   Zdroj: Pestovanie pre sebestačnosť v1.2, kap. 9, 11.3 a 16. */
const TYPY = { P: "predpestovanie (liaheň)", V: "výsev vonku", VS: "výsadba von", S: "skleník / kvetináče" };

// [názov, prvok (K/L/Kv/P), min. teplota pôdy °C, [[typ, "MM-DD", "MM-DD"], ...], záhon/pole]
const PLODINY = [
  ["Zemiaky", "K", 8, [["V", "04-10", "04-25"]], "D1–D3, P1"],
  ["Rajčiny", "P", 12, [["P", "03-10", "03-20"], ["S", "05-01", "05-20"], ["VS", "05-15", "06-05"]], "D4–D5"],
  ["Paprika", "P", 14, [["P", "02-15", "03-05"], ["VS", "05-15", "06-05"]], "D6"],
  ["Baklažán", "P", 15, [["P", "02-01", "02-20"], ["S", "05-01", "05-31"]], "skleník"],
  ["Kapusta zásobná", "L", 7, [["P", "04-15", "05-10"], ["VS", "05-25", "06-20"]], "A1–A2"],
  ["Kapusta skorá", "L", 5, [["P", "02-15", "03-01"], ["VS", "04-01", "04-15"]], "A"],
  ["Kel kučeravý", "L", 7, [["P", "05-01", "06-30"], ["VS", "06-01", "07-31"]], "A3"],
  ["Kaleráb", "L", 6, [["P", "02-01", "03-31"], ["V", "04-01", "07-31"]], "A4"],
  ["Brokolica, karfiol", "Kv", 7, [["P", "03-01", "03-31"], ["VS", "04-01", "04-30"], ["P", "06-01", "06-30"], ["VS", "07-01", "07-31"]], "A4–A5"],
  ["Pór", "L", 6, [["P", "02-15", "03-15"], ["VS", "05-01", "06-30"]], "A6"],
  ["Zeler buľvový", "K", 10, [["P", "02-01", "02-15"], ["VS", "05-15", "05-25"]], "A7"],
  ["Uhorky", "P", 15, [["P", "04-20", "05-05"], ["VS", "05-15", "06-10"]], "A8"],
  ["Cukety", "P", 14, [["P", "05-01", "05-10"], ["VS", "05-15", "06-05"]], "A8"],
  ["Tekvice zásobné", "P", 14, [["P", "05-01", "05-10"], ["V", "05-15", "06-05"]], "A8, P5"],
  ["Mrkva skorá", "K", 7, [["V", "03-25", "04-15"]], "B1"],
  ["Mrkva zásobná", "K", 8, [["V", "05-25", "06-15"]], "B2"],
  ["Cvikla", "K", 8, [["V", "04-25", "06-15"]], "B3"],
  ["Petržlen koreňový", "K", 5, [["V", "03-15", "04-15"]], "B4"],
  ["Paštrnák", "K", 5, [["V", "03-01", "04-30"]], "B4"],
  ["Cibuľa sadzačka", "K", 6, [["V", "03-25", "04-15"]], "B5"],
  ["Cibuľa zo semena", "K", 6, [["P", "02-01", "02-20"], ["V", "03-01", "03-31"]], "B6"],
  ["Cesnak ozimný", "K", 5, [["V", "10-05", "11-15"]], "B7"],
  ["Reďkovka", "K", 5, [["V", "03-01", "09-30"]], "medziplodina"],
  ["Čierna reďkev", "K", 8, [["V", "07-01", "07-31"]], "B8"],
  ["Šalát", "L", 5, [["P", "03-01", "09-15"], ["V", "04-01", "09-15"]], "B8, C8"],
  ["Špenát", "L", 4, [["V", "03-01", "04-30"], ["V", "08-15", "09-15"]], "B1 → C"],
  ["Mangold", "L", 6, [["V", "04-01", "07-31"]], "C"],
  ["Polníček", "L", 5, [["V", "08-15", "09-15"], ["S", "09-01", "10-15"]], "C8, skleník"],
  ["Čínska kapusta", "L", 10, [["V", "07-25", "08-10"]], "A8"],
  ["Fazuľa struková", "P", 12, [["V", "05-15", "07-15"]], "C1–C2"],
  ["Fazuľa suchá", "P", 12, [["V", "05-15", "05-25"]], "P2"],
  ["Hrach", "P", 5, [["V", "03-10", "04-15"]], "C3–C4"],
  ["Bôb", "P", 4, [["V", "03-01", "04-10"]], "C5"],
  ["Kukurica cukrová", "P", 10, [["V", "05-15", "05-25"]], "D7–D8, P5"],
  ["Jahody (výsadba)", "P", 10, [["VS", "08-01", "09-10"]], "trvalky"],
  ["Bazalka", "L", 15, [["P", "03-15", "04-30"]], "skleník"],
  ["Kôpor", "L", 8, [["V", "03-15", "08-31"]], "C6–C7"],
  ["Ovocné stromy, kríky", "P", 0, [["VS", "10-20", "11-30"], ["VS", "03-01", "04-10"]], "sady"],
  ["Raž + vika (zelené hnojenie)", "L", 5, [["V", "09-01", "10-15"]], "voľné plochy"]
];

// [mesiac, liaheň/skleník, vonku – výsev a výsadba, zber, ostatné]
const PRACE = [
  ["Január", "plán záhonov, objednávka semien a sadby, test klíčivosti; mikrozelenina", "—", "pivnica, kel, pór, ružičkový kel", "inventúra semien a zásob"],
  ["Február", "zeler, cibuľa zo semena, pór, paprika, baklažán, skorá kapusta (liaheň od 1. 2.)", "—", "pivnica", "rez jadrovín, predklíčenie zemiakov (koniec II)"],
  ["Marec", "rajčiny (10.–20. 3.), šalát, kaleráb, kapustoviny", "bôb, hrach, cibuľa sadzačka, mrkva skorá, petržlen, paštrnák, špenát, reďkovka", "posledné zásoby", "kompost na záhony"],
  ["Apríl", "uhorky, tekvice, cukety (koniec IV), neskorá kapusta", "zemiaky (10.–25. 4.), cvikla, šalát, kapustoviny pod textíliou", "špenát, reďkovka, rebarbora", "sieť na kapustoviny, kosenie zeleného hnojenia"],
  ["Máj", "priesady von, otužovanie", "po 15. 5.: rajčiny, papriky, tekvicovité, fazuľa, kukurica, zeler, pór; mrkva zásobná", "šalát, kaleráb, jahody", "mulč, predaj priesad, zapnúť závlahu"],
  ["Jún", "vyštipovanie rajčín", "neskorá kapusta, kel, fazuľa 2. výsev, mrkva zásobná do 15. 6.", "jahody, hrach, bôb, skoré zemiaky, cesnak (koniec VI)", "stvoly cesnaku, kontrola pásavky"],
  ["Júl", "hlavný zber rajčín a uhoriek", "mrkva (do 10. 7.), kaleráb, čínska kapusta, endívia, fazuľa 3. výsev, čierna reďkev", "cesnak, cibuľa, uhorky, ríbezle, marhule, maliny", "nakladanie uhoriek, sušenie bylín, semená"],
  ["August", "zimný šalát do kvetináčov", "zimný špenát, polníček, reďkovka; výsadba jahôd", "rajčiny, paprika, fazuľa, slivky, broskyne", "passata, lekvár, sušenie; semená rajčín a uhoriek"],
  ["September", "presun zimných kvetináčov do skleníka", "raž + vika (do 15. 10.)", "zemiaky zásobné, tekvice, jablká, hrušky, cvikla", "mušt, kyslá kapusta"],
  ["Október", "zimná listová zelenina", "cesnak (5. 10.–15. 11.), stromy a kríky (koniec X–XI)", "kapusta, mrkva, petržlen, zeler, kaleráb, reďkev, orechy", "pivnica a krecht, rozbor pôdy, lístie na kompost"],
  ["November", "zimná listová, mikrozelenina", "výsadba stromov a kríkov", "pór, kel, ružičkový kel, paštrnák", "mulčovanie, čistenie náradia"],
  ["December", "mikrozelenina, klíčky", "—", "zo zásob a skleníka", "inventúra semien a zásob, vyhodnotenie roka"]
];

// Fenologický kalendár (príroda ukazuje skutočný stav sezóny – lepšie ako dátum)
const FENO = [
  { key: "lieska", faza: "Predjarie", znak: "Lieska práši (jahňady), kvitnú snežienky", co: "Začať liaheň (zeler, paprika, cibuľa zo semena). Vonku pod textíliu bôb." },
  { key: "podbel", faza: "Predjarie", znak: "Kvitne podbeľ a podbeľka, rašia pupene ríbezlí", co: "Výsev hrachu, bôbu, špenátu, reďkovky. Pôda ≈ 5 °C." },
  { key: "forzytia", faza: "Prvá jar", znak: "Kvitne forzýtia, trnka, čerešňa vtáčia (rašenie)", co: "Mrkva, petržlen, paštrnák, cibuľa sadzačka, šalát vonku. Rez ruží. Pôda ≈ 7 °C." },
  { key: "hruska", faza: "Prvá jar", znak: "Kvitnú hrušky a čerešne, olistenie brezy", co: "Sadiť zemiaky (pôda ≈ 8 °C), kapustoviny pod textíliou, cvikla." },
  { key: "jablon", faza: "Plná jar", znak: "Kvitnú jablone a orgován", co: "Vonku fazuľa a kukurica až po odkvitnutí orgovánu; prihŕňať zemiaky; mulč." },
  { key: "baza", faza: "Skoré leto", znak: "Kvitne baza čierna, končia „zamrznutí“", co: "Von rajčiny, papriky, uhorky, tekvice, cukety (pôda ≥ 12–15 °C). Výsadba zásobnej kapusty." },
  { key: "lipa", faza: "Leto", znak: "Kvitne lipa malolistá", co: "Zber cesnaku a skorých zemiakov; výsev mrkvy na zimu do 10. 7., čierna reďkev." },
  { key: "jablka", faza: "Neskoré leto", znak: "Dozrievajú skoré jablká, kvitne vres", co: "Výsev polníčka, zimného špenátu, výsadba jahôd." },
  { key: "bazaplod", faza: "Skorá jeseň", znak: "Dozrieva baza čierna, kvitnú astry", co: "Zber tekvíc a zásobných zemiakov; raž + vika na voľné záhony." },
  { key: "gastan", faza: "Plná jeseň", znak: "Padajú gaštany, žltne lístie", co: "Sadiť cesnak, uskladniť koreňovú zeleninu do pivnice." },
  { key: "opad", faza: "Neskorá jeseň", znak: "Opadáva lístie stromov", co: "Výsadba stromov a kríkov (prostokorenné), mulč, kompostovanie lístia." },
  { key: "mraz", faza: "Zima", znak: "Pôda trvalo zamrznutá", co: "Plánovanie, objednávka semien, rez ovocia v predjarí." }
];

// Životnosť semien (roky) – kľúčové slovo v názve plodiny
const ZIVOTNOST = { "cibuľ": 1, "paštrnák": 1, "pór": 2, "petržlen": 2, "kukuric": 2, "paprik": 3, "fazuľ": 3, "hrach": 3, "bôb": 3, "mrkv": 3, "špenát": 3, "kôpor": 3, "šalát": 4, "kapust": 4, "kel": 4, "kaleráb": 4, "brokolic": 4, "karfiol": 4, "zeler": 4, "reďk": 4, "polníček": 4, "baklaž": 4, "rajčin": 5, "paradaj": 5, "tekvic": 5, "cuket": 5, "cvikl": 5, "mangold": 5, "bazalk": 5, "uhork": 6 };

// Ročné ciele zberu v kg (4 osoby + 25 % barter, kap. 3)
const CIELE = [
  ["Zemiaky", ["zemiak"], 400], ["Kapusta", ["kapust"], 125], ["Mrkva", ["mrkv"], 75], ["Cvikla", ["cvikl"], 40],
  ["Petržlen, zeler, paštrnák", ["petržlen", "zeler", "paštrnák"], 40], ["Cibuľa", ["cibuľ"], 60], ["Cesnak", ["cesnak"], 13], ["Pór", ["pór"], 20],
  ["Rajčiny", ["rajčin", "paradaj"], 150], ["Paprika", ["paprik"], 40], ["Baklažán", ["baklaž"], 15], ["Uhorky", ["uhork"], 50], ["Cukety", ["cuket"], 30],
  ["Tekvice", ["tekvic", "hokkaido", "butternut"], 100], ["Fazuľa struková", ["fazuľa struk", "fazuľka"], 25], ["Fazuľa suchá", ["fazuľa such"], 25],
  ["Hrach + bôb", ["hrach", "bôb"], 30], ["Listová zelenina", ["šalát", "špenát", "mangold", "polníček", "listov"], 60], ["Kukurica", ["kukuric"], 15], ["Jahody", ["jahod"], 25]
];

const ZAHONY = {
  A: ["kapusta zásobná", "kapusta + červená", "kel + ružičkový kel", "kaleráb + brokolica", "karfiol", "pór", "zeler buľvový", "uhorky, cukety, Hokkaido"],
  B: ["mrkva skorá", "mrkva zásobná", "cvikla", "petržlen + paštrnák", "cibuľa sadzačka", "cibuľa zo semena", "cesnak", "listová zelenina"],
  C: ["fazuľa struková", "fazuľa 2. výsev", "hrach", "hrach cukrový", "bôb", "bylinky jednoročné", "bylinky jednoročné", "nechtík, reďkovka, šalát"],
  D: ["skoré zemiaky", "skoré zemiaky", "skoré zemiaky", "rajčiny pod strieškou", "rajčiny pod strieškou", "papriky pod strieškou", "kukurica cukrová", "kukurica cukrová"],
  P: ["zemiaky zásobné", "suché strukoviny", "krmivo pre sliepky", "ďatelina / zelené hnojenie", "tekvice + kukurica"]
};

const SEMENA_PLAN = [["zemiaky","Agria"],["zemiaky","Sarpo Mira"],["rajčina","Stupické polní tyčkové rané"],["rajčina","Start S"],["rajčina","San Marzano"],["rajčina","Gardener's Delight"],["paprika","California Wonder"],["paprika","Kalocsai"],["baklažán","Black Beauty"],["kapusta","Brunšvická"],["kapusta červená","Kalibos"],["kel kučeravý","Westlandse Winter"],["kaleráb","Superschmelz"],["mrkva","Nantes"],["mrkva","Rote Riesen"],["cvikla","Detroit"],["petržlen koreňový","Polodlhý"],["zeler","Pražský obrovský"],["paštrnák","Guernsey"],["cibuľa","Všetana"],["pór","Bleu de Solaise"],["uhorka","Delikates"],["uhorka","Marketmore 76"],["cuketa","Black Beauty"],["tekvica","Hokkaido"],["tekvica","Butternut"],["fazuľa struková","Saxa"],["fazuľa suchá","Borlotti"],["fazuľa šarlátová","Painted Lady"],["hrach","Kelvedon Wonder"],["hrach cukrový","Oregon Sugar Pod"],["bôb","Aquadulce Claudia"],["šalát","Maikönig"],["šalát","Winter Density"],["špenát","Giant Winter"],["mangold","Fordhook Giant"],["kukurica cukrová","Golden Bantam"],["polníček","OP odroda"]];
