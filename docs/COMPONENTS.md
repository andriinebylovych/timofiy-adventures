# Каталог

| Персонаж | Налаштування та анімації |
| --- | --- |
| `transformer` | `color, eyeColor, form` (robot/car); усі пози, окрема двонапрямна команда `transform`. |
| `robot` | `color, eyeColor`; усі пози, крім `drive, transform`. |
| `monster` | Темний важкий робот, `color, eyeColor, heads` (1–3, типово 2). Усі пози, крім `drive, transform`. |
| `car` | `color`; `idle, drive, stop, wait, turn`. |

Спільні поля: `id,type,x,y,zIndex,scale,rotation,direction,opacity,visible,state`. Колір зручно задавати у форматі `#rrggbb`. Рух у просторі — `move`, а не сама поза.

Пози: `idle, walk, run, jump, drive, stop, look, turn, talk, transform, attack, defend, dodge, fall, getUp, celebrate, wait`. Поза `transform` додає підйом під час складання; сама зміна форми задається командою `transform`.

- **Декорація `city`:** сутінки, хмари, два шари будівель, ліхтарі й дві смуги транспорту, погода `clear` або `rain`. Рух міста керується часом мультфільму й не потребує команд. Транспорт типово ввімкнений.
- **Ефекти:** `sparks, smoke, dust, flash, glow, shockwave, trail, energy`. `size` змінює масштаб розльоту або радіус; `intensity` — кількість частинок або силу світіння.
- **Звуки:** `step, engine, transform, hit, energy, flash, mechanism`.
- **Спеціальна сцена `signal`:** анімована сигнальна зірка в заданій точці `x,y`.
