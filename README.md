# Український переклад Foundry VTT і D&D 5e

Модуль для [Foundry VTT](https://foundryvtt.com) 14: українською стають інтерфейс Foundry, система D&D Fifth Edition
(`dnd5e`) і збірники SRD 5.2, які йдуть разом із системою.

## Що перекладено

- **Інтерфейс:** ядро Foundry VTT 14, система dnd5e, Babele, libWrapper і кілька популярних модулів (Dice So Nice,
  Token Action HUD, Carousel Combat Tracker, Sequencer, Ready Set Roll). Понад 99 %.
- **Істоти SRD** (збірник «Істоти» системи dnd5e): імена, назви й описи дій і предметів, назви й описи ефектів.
- **Спорядження SRD** (збірник «Спорядження»): увесь збірник, 635 записів — зброя, обладунки, інструменти, звичайні
  речі й 384 магічні предмети: описи, назви після зачарування («Кольчуга з міфрилу»), мітки кидків, описи невпізнаних
  предметів.

**Ще англійською:** закляття, класи, походження й таланти SRD; закляття й спорядження, вбудовані в аркуші істот;
сторінки правил. Повний переклад цього є в нашому перекладі «Книги гравця 2024», але він лише для власників книги
й поширюється приватно.

## Що потрібно

| Що | Версія |
|---|---|
| Foundry VTT | 14 (перевірено на 14.368) |
| Система D&D Fifth Edition (`dnd5e`) | 6.0.5 |
| Модуль Babele (разом із libWrapper) | 2.9.1 |

Переклад зібрано під ці версії. З новішою dnd5e частина тексту може лишитися англійською, доки ми його не оновимо.

## Встановлення

1. Запустіть Foundry → **Add-on Modules** (Додаткові модулі) → **Install Module** (Встановити модуль).
2. Унизу вікна в поле **Manifest URL** вставте посилання й натисніть **Install**:

   ```
   https://github.com/foundry-dnd-ua/dnd5e-ua/releases/latest/download/module.json
   ```

3. Там само встановіть **Babele** (пошуком за назвою); Foundry запропонує поставити й libWrapper — погодьтеся.
4. **Configuration** (Налаштування) → **Default Language** → «Українська (Ukrainian)» → **Save Changes**.
5. Відкрийте світ → бічна панель, вкладка з шестернею → «Керувати модулями» → позначте «Український переклад: ядро
   Foundry + D&D 5e», «Babele» і «libWrapper» → збережіть.

Оновлення Foundry запропонує сам: **Add-on Modules** → **Update All** (Оновити все).

Гравцям, у кого лишилася англійська: бічна панель → **Game Settings** → **Core** → **Language Preference** →
«Українська (Ukrainian)».

Записи, які ви перетягли у світ до встановлення перекладу, лишаться англійською: перетягніть їх зі збірника ще раз.

## Помилки й терміни

Знайшли помилку чи знаєте кращий термін — відкрийте [Issues](https://github.com/foundry-dnd-ua/dnd5e-ua/issues):
де побачили (збірник і запис або вікно Foundry), що написано зараз, як краще й чому.

## Ліцензія й авторство

Переклад — MIT (див. `LICENSE`), автори — майстри D&D українською (foundry-dnd-ua).

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC,
available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0
International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Цей модуль не пов'язаний з Wizards of the Coast і Foundry Gaming LLC і не схвалений ними.
