// Реєструє українські переклади вмісту компендіумів (книги гравця тощо) у Babele.
// Babele вимагає реєстрації саме в хуку babele.init — до запуску сесії перекладу.
// Файли лежать прямо в теці compendium/ і називаються <колекція>.json,
// наприклад dnd-players-handbook.origins.json. Записи ключуються за _id документа.
//
// Конвертер «dnd5e-ua.postupy» (2026-10-15): назви й підказки поступів (system.advancement) — стовпці таблиці класу
// (ScaleValue: «Ушкодження люті», «Лють»…), кроки вікна підвищення рівня, вкладка «Поступ». У файлі збірника:
//   "mapping": { "advancement": { "path": "system.advancement", "converter": "dnd5e-ua.postupy" } }
//   запис: "advancement": { "<_id поступу>": { "title"?: "…", "hint"?: "…" } }
// Ключ — _id поступу (у копіях на аркушах і в готових персонажах він той самий, що в записі).
// Назва поступу в даних книги — title, після міграції dnd5e 6 — name: пишемо в те поле, яке є.
// ScaleValue без явного configuration.identifier: dnd5e бере identifier з назви (formatIdentifier, dnd5e.mjs:185,
// ScaleValueAdvancement#identifier) — кирилицю він викидає, і @scale.<клас>.<…> у формулах («rages», «brutal-strike»)
// зламався б. Тому перед заміною назви конвертер записує identifier, виведений з англійської назви, явно.
const formatIdentifier = (назва) => {
  const f = globalThis.dnd5e?.utils?.formatIdentifier;
  if (typeof f === "function") return f(назва);
  return String(назва).replaceAll(/(\w+)([\\|/])(\w+)/g, "$1-$3").slugify({ strict: true });
};

function перекластиПоступ(поступ, переклад) {
  if (!поступ || typeof поступ !== "object" || !переклад || typeof переклад !== "object") return поступ;
  const out = foundry.utils.deepClone(поступ);
  const поле = ("title" in out) ? "title" : "name";
  const англійська = String(out.title || out.name || "");
  if ((typeof переклад.title === "string") && переклад.title.trim()) {
    if ((out.type === "ScaleValue") && англійська && !out.configuration?.identifier) {
      out.configuration = { ...(out.configuration ?? {}), identifier: formatIdentifier(англійська) };
    }
    out[поле] = переклад.title;
  }
  if ((typeof переклад.hint === "string") && переклад.hint.trim()) out.hint = переклад.hint;
  return out;
}

/** Конвертер Babele (функція: value, translation, data…): system.advancement — об'єкт за _id чи старий масив. */
function postupy(value, translation) {
  if (!value || !translation || (typeof translation !== "object")) return value;
  if (Array.isArray(value)) return value.map(поступ => перекластиПоступ(поступ, translation[поступ?._id]));
  return Object.fromEntries(Object.entries(value).map(([id, поступ]) => [id, перекластиПоступ(поступ, translation[поступ?._id ?? id])]));
}

// Конвертер «dnd5e-ua.zacharuvannia» (2026-10-17): назва предмета, яку задає зачарування dnd5e — ефект типу enchantment
// зі зміною name у режимі override: «Mithral {}», «Vicious {}», «{} of the War Mage, +1». dnd5e підставляє в «{}» назву
// самого предмета (applyChangeField, dnd5e.mjs:7751), а вона вже українська — виходило «Mithral Лати». Переклад — ПОВНА
// назва без «{}» («Міфрилові лати»): прикметник мусить узгоджуватись з родом і числом предмета. У файлі збірника:
//   "mapping": { "items": { …, "mapping": { "effects": { …, "mapping": {
//     "nameChange": { "path": "system.changes", "converter": "dnd5e-ua.zacharuvannia" } } } } } }
//   запис ефекту вкладеного предмета: "nameChange": "Міфрилові лати"
// Шаблони «Книги гравця» (фаза 2а): закляття й здібності, які dnd5e копіює на чужу зброю чи закляття гравця, — «{} (True
// Strike)» (override) чи «, Pact Weapon» (режим add — рядок дописується в кінець назви; пробіл на початку Foundry
// обрізає, тож суфікс — через кому). Переклад: «{} (Справжній удар)», «, Угода клинка». Мапа "effects" — тоді прямо в
// мапі збірника предметів. Add зі «{}» у даних — вада джерела («Magic {} +3»: dnd5e дописав би «Довгий мечMagic {} +3»),
// тож такій зміні з перекладом зі «{}» конвертер ставить override — «{}» підставляється, як у +1 і +2.
// Без extract навмисно: оригінальних змін ефектів Babele не запам'ятовує (flags.babele.originalPayload — як і було).
const ЗМІНИ_НАЗВИ = new Set(["override", "add"]);
function zacharuvannia(value, translation) {
  if (!Array.isArray(value) || (typeof translation !== "string") || !translation.trim()) return value;
  return value.map(зміна => {
    if ((зміна?.key !== "name") || !ЗМІНИ_НАЗВИ.has(зміна.type)) return зміна;
    const нова = { ...зміна, value: translation };
    if ((зміна.type === "add") && translation.includes("{}")) нова.type = "override";
    return нова;
  });
}

Hooks.once("babele.init", (babele) => {
  babele.register({ module: "dnd5e-ua", lang: "uk", dir: "compendium" });
  babele.registerConverters({ "dnd5e-ua.postupy": postupy, "dnd5e-ua.zacharuvannia": zacharuvannia });
});

// Базові предмети SRD (2026-10-16): у compendium/dnd5e.equipment24.json — ЛИШЕ назви 87 базових предметів (зброя,
// обладунки, щит, інструменти): dnd5e бере їх з індексу цього збірника у виборі володінь, на вкладці «Розвиток», у блоці
// «Інструменти» аркуша. Описи SRD не перекладаємо. З 2026-10-17 — ще 3 назви поза CONFIG (Unarmed Strike ×2,
// Three-dragon ante): у теках збірника вони стоять серед базових.
// Побічний ефект без цього хука: вкладена копія такого предмета (спорядження монстрів SRD dnd5e.actors24 — «Shield»
// гоблінів і вартових, інструменти готових персонажів) шукає переклад за джерелом (_stats.compendiumSource) і тепер
// знаходить його в dnd5e.equipment24 — лише назву. Досі Babele, не знайшовши там нічого, брав для неї повний переклад
// «Книги гравця» (той самий _id, «phbarmShield0000»), з описом. Тож копії — переклад книги. Сам базовий предмет (запис
// збірника й індексу, _id — ключ запису) лишається лише з назвою.
// Порядок злиття (2026-10-17): книга ПОВЕРХ перекладу з файлу SRD. Той, крім назви (вона та сама — збирач звіряє),
// несе й поля, які мапа Item лише переписала з оригіналу: ефекти копії англійською. Навпаки (SRD поверх книги, як було
// 16.10) у копії «Беззбройного удару» Merric ефекти «Схоплений» / «Збитий з ніг» ставали «Grappled» / «Prone».
// Babele викликає хук для кожного документа, який має переклад (MappedCompendium.translate → translateDocumentData).
// Переклад SRD, крок 2 (2026-12-11): закляття, класи, таланти й походження SRD теж мають свій переклад (лише назва, де
// англійський текст SRD інший, ніж у книзі; без матеріалів, вимог, поступів). Копії в акторах SRD (dnd5e.actors24: закляття
// монстрів, класи й риси) без хука взяли б саме його — Babele шукає спершу у збірнику джерела — замість повного перекладу
// книги, як досі. Тож той самий механізм: збірник SRD → збірники книги з тим самим _id (перший, де є переклад; «Blessed
// Warrior» / «Druidic Warrior» classes24 у книзі — серед талантів). У збірці без книги хук мовчить — діє переклад SRD.
// Копії в акторах мають інший _id, ніж запис збірника (звірено копією dnd5e.actors24 6.0.5: усі копії з цих збірників).
const SRD_КНИГА = {
  "dnd5e.equipment24": ["dnd-players-handbook.equipment"],
  "dnd5e.spells24": ["dnd-players-handbook.spells"],
  "dnd5e.classes24": ["dnd-players-handbook.classes", "dnd-players-handbook.feats"],
  "dnd5e.feats24": ["dnd-players-handbook.feats"],
  "dnd5e.origins24": ["dnd-players-handbook.origins"]
};
// id збірника з метаданих: «dnd5e.equipment24»; немає id — як рахує сам Babele (MappedCompendiums#collectionOf)
const idЗбірника = (м) => м?.id ?? ((м?.packageName && м?.name) ? `${м.packageType === "world" ? "world" : м.packageName}.${м.name}` : null);
Hooks.on("babele.translateDocumentData", (контекст) => {
  try {
    const збірникиКниги = SRD_КНИГА[idЗбірника(контекст?.metadata ?? контекст?.pack?.metadata)];
    if (!збірникиКниги) return;
    const джерело = контекст.source;
    if (!джерело?._id || контекст.pack?.translationEntries?.at?.(джерело._id)) return;   // сам запис збірника
    const середовище = (typeof контекст.runtime?.runtime === "function") ? контекст.runtime.runtime() : контекст.runtime;
    const книга = збірникиКниги.map(кол => середовище?.mappedCompendiumFor?.(кол))
      .find(з => з?.hasTranslation?.(джерело, "Item", середовище));
    if (!книга) return;
    const зКниги = книга.translate(джерело, true, середовище);
    if (!зКниги || (typeof зКниги !== "object")) return;
    контекст.translated = foundry.utils.mergeObject(контекст.translated ?? {}, зКниги, { inplace: false });
  } catch (помилка) {
    console.warn("dnd5e-ua | переклад копії предмета SRD з «Книги гравця» не вдався", помилка);
  }
});
