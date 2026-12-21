# Каталог

| Персонаж | Налаштування та анімації |
| --- | --- |
| `transformer` | `color, eyeColor, form` (robot/car); усі пози, окрема двонапрямна команда `transform`. |
| `robot` | `color, eyeColor`; усі пози, крім `drive, transform`. |
| `monster` | Темний важкий робот, `color, eyeColor, heads` (1–3, типово 2). Усі пози, крім `drive, transform`. |
| `pillarMonster` | Стовп без рук і ніг, `color, eyeColor, heads` (1–3, типово 2). Ковзає з `walk`, дістає язиком з `tongueLash`, висуває голову й змикає щелепу з `bite`. Також підтримує `idle, stop, look, talk, dodge, celebrate, wait`. |
| `car` | `color`; `idle, drive, stop, wait, turn`. |

Спільні поля: `id,type,x,y,zIndex,scale,rotation,direction,opacity,visible,state`. Колір зручно задавати у форматі `#rrggbb`. Рух у просторі — `move`, а не сама поза.

Пози: `idle, walk, run, jump, drive, stop, look, turn, talk, transform, attack, defend, dodge, fall, getUp, celebrate, wait`. Поза `transform` додає підйом під час складання; сама зміна форми задається командою `transform`.

Для роботів `breakApart` роз'єднує деталі броні й гасить очі. Задай `"after":"broken"`, щоб залишити пошкоджений вигляд. Удар або укус сам собою не змінює стан іншого персонажа: пошкодження задає сценарій.

- **Декорація `city`:** сутінки, хмари, два шари будівель, ліхтарі й дві смуги транспорту, погода `clear` або `rain`. Рух міста керується часом мультфільму й не потребує команд. Транспорт типово ввімкнений.
- **Ефекти:** `sparks, smoke, dust, flash, glow, shockwave, trail, energy`. `size` змінює масштаб розльоту або радіус; `intensity` — кількість частинок або силу світіння.
- **Звуки:** `step, engine, transform, hit, energy, flash, mechanism`.
- **Спеціальна сцена `signal`:** анімована сигнальна зірка в заданій точці `x,y`.

- **`rocket`:** `rocketFlight` (вогонь двигуна), `rocketLand` (згасання), `rocketDeploy` (розкладання ніг), `rocketStand`, `rocketBoard` (люк), `rocketWalk`, `rocketStow` (складання ніг зі стартом), `idle`.
- **`astronaut`:** колір скафандра `color`; `idle, walk, run, look, celebrate, wait`.
- **Космічні декорації:** `starflight` (рухомі зорі й планети), `violetPlanet` (фіолетова поверхня), `earthHome` (земний пейзаж).
- **Космічні сцени:** `spaceChase` (гра з астероїдами; поля `rocket` і `pursuer` — ID персонажів), `spaceFade` (затемнення для зміни декорації в середині кліпу), `earthAhead` (Земля на підльоті).

- **Захисник будинку:** `guardianSkeleton` (`variant`: `gold`, `bone`, `frost`; додаткові пози `guardianBow`, `guardianWindowTalk`, `guardianStraighten`); `soupResident` (`color`, поза `soupEat`); `guardianLetter` (одна або дві голови, спільна модель із `pillarMonster`); `gardenVisitor` (`variant`: `sun`, `puff`; додаткові пози `gardenFear`, `gardenFlee`).
- **Декорації будинку:** `guardianGarden` і `guardianKitchen`; спеціальні сцени `soupTable`, `guardianGate`, `guardianCloud`, `guardianFade`, `guardianEnd`. Інтерактивний кліп `guardianTask` має фази `duel`, `finish`, `patrol`, `scan`.
- **Звуки захисника:** `guardianBurst`, `guardianScan`, `guardianGardenTone`.
- **Два захисники:** `guardianSkeleton` з `variant: "silver"` використовує той самий кістяк і броню, що й `gold`, у срібній палітрі. Для `soupResident` варіант `pasta` малює виделку; `soupTable` із `meal: "pasta"` малює макарони (з `lastServing: true` — меншу порцію).
- **Оборона будинку:** інтерактивна фаза `defense` кліпу `guardianTask` приймає ID захисника (`hero`) і супротивника (`enemy`). За `invisible: true` супротивник плавно зникає, але його кроки чути й далі. Керування: стрілки й пробіл або екранні кнопки. Три влучання завершують бій.
- **Дзвінок із дому:** `guardianCall` малює телефон у точці `x,y`; звуки `guardianPhone`, `guardianStomp` та `guardianFork` — дзвінок, тупіт і дзенькіт виделки.

### Космічний захисник

`cosmicDefender` — інтерактивна аркада з автоматичним вогнем для одного або двох гравців. Блокувальна сцена сама показує меню, паузу та підсумок бою. Див. [запуск і налаштування](COSMIC_DEFENDER.md).

### Втеча від кота Рудика

`forestChase` — блокувальна гра на три дороги. Натискай або утримуй авто, «Поштовх!» чи пробіл. Події запускають вбудовані репліки `chaseTurbo` і `chaseJump` разом із субтитрами.
