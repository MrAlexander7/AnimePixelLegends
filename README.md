# Anime Pixel Legends — Тактичний Командний Центр v2.0

Повноцінний україномовний калькулятор командного імпакту, 1-клік автозбирач пачок під власних героїв («Мій Бокс») та повна вбудована енциклопедія для режиму Roblox **[Anime Pixel Legends](https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends)** (оновлено включно з патчами **25–26.12**: *Masks & Reapers*, *Krampus Raid*, *Owl Empress Raid*, *Guild Lv.75 & Reaper Season Pass*).

**Жива версія (GitHub Pages):** https://mralexander7.github.io/AnimePixelLegends/

## Головні можливості v2.0

- **Усі 108 офіційних героїв (~208 форм із пробудженнями):** включно з Divine *Masked Sovereign* і *Soul King*, Secret *Stitched Scythemaster* і *Absolute Despair*, Mythic *Krampus*, *Dragonfire Brawler*, *Twilight Wing*, *Mask Maker* та всіма F2P Rare–Legendary героями.
- **Усі 26 офіційних командних зв’язок (Team-Ups):** автоматична активація дуетів і тріо (`+30%…+70% ATK`, `-20% вхідного урону`, стартові дебафи) із точним внутрішньоігровим правилом однієї найсильнішої зв’язки на героя та підказками кого додати в 1 клік.
- **«Мій Бокс» + Розумний Автозбір Команди за 1 клік (`< 35 мс`):** відмітьте наявних героїв, копії спорядження (`×1…×4` або режим «Пісочниці»), петів і амулети — алгоритм сам збере найкращу четвірку під вибраний режим, розставить Передню (Слоти 1–2) та Задню (Слоти 3–4) лінії, роздасть шмот без дублікатів і складе 3-кроковий план подальшого фарму.
- **Усі режими PvE + Ranked Arena (PvP):**
  - *Постійні та івентові Рейди:* Owl Empress (2 фази), Arsenal Horror, Siege Golem, Krampus.
  - *Elemental Rush (5 доменів):* Ifrit, Puck, Guanyin, Adam, Statue of God із жорсткою перевіркою моно-стихії та `-50%` лікування.
  - *World Boss & Secret Boss:* Abyssal Devil (розрахунок порогів `1…4+ Loot Bags`) та Golden Sky Emperor.
  - *Бос Гільдії (Spiral Nemesis), Сюжет World 2 (Ant Nest 480k), Infinite Mode* та *Ranked Arena (PvP)* (оцінка стартового 10с бурсту, швидкості першої ульти, контролю й антихілу).
  - Підтримка **10 страв Кухні**, **15 Guild Skills (Гільдія Lv.75)**, правила **Overcap** та імунітетів босів.
- **10 Готових Мета-Шаблонів та Вбудована Вікі (128 предметів шмоту, 14 крестів, 22 пети, 12 амулетів):** з точними місцями дропу, умовами крафту й миттєвою приміркою в команду.

## Локальний запуск

```bash
npm install
npm run dev
```

Перевірка тестів та продакшн-збірки:

```bash
npm test
npm run build
```

## Автооновлення на GitHub Pages

Кожен `git push` у гілку `main` автоматично запускає GitHub Actions (`.github/workflows/deploy.yml`), проганяє тести, збирає проєкт і оновлює живий сайт на GitHub Pages за ~40–60 секунд.
