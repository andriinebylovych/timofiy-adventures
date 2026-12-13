# Сценарії v1

Час у секундах, координати на полотні 1280 × 720, `rotation` у радіанах. Персонаж прив’язаний до точки біля ступень. Команди верхнього рівня йдуть послідовно. Тривалість `parallel` — максимум його гілок; `sequence` — сума; при однаковому часі діє порядок оголошення.

```json
{
  "version": 1,
  "id": "city-walk",
  "title": "Прогулянка",
  "background": "city",
  "characters": [{"id":"hero","type":"transformer","x":250,"y":575}],
  "timeline": [
    {"action":"parallel","actions":[
      {"action":"move","target":"hero","to":{"x":760},"duration":3},
      {"action":"animate","target":"hero","animation":"walk","duration":3},
      {"action":"camera","follow":"hero","to":{"zoom":1.1},"duration":3}
    ]},
    {"action":"dialogue","target":"hero","text":"Привіт!","duration":2,"speak":true},
    {"action":"end"}
  ]
}
```

| Команда | Поля |
| --- | --- |
| `spawn`, `remove` | `character` (опис нового персонажа) / `target`. ID у всіх початкових та створюваних персонажів унікальні. |
| `move`, `set` | `target`, `to` з числовими `x,y,zIndex,scale,rotation,opacity` і `duration` / `target`, `values` з тими ж полями плюс `visible,direction`. |
| `animate` | `target, animation, duration`; `after` за замовчуванням `idle`. Пізніша команда перериває кліп і плавно переходить з поточної пози. |
| `transform` | `target, into, duration`; `into`: `car` або `robot`. Тільки для трансформера. |
| `dialogue` | `text, duration`; опціонально `target, speak`. Для руху рота паралельно запусти `talk`. |
| `wait`, `waitForTap`, `end` | `duration` для `wait`; решта без параметрів та поза `parallel`. `waitForTap` ставить історію на паузу до натискання кнопки. `end` завершує історію; без нього історія закінчується в кінці розкладу. |
| `parallel`, `sequence`, `repeat` | `actions`; для повтору ще `count` від 1 до 100. |
| `effect` | `id, duration`; опціонально `x,y,color,size,intensity`. |
| `sound` | `id` з каталогу або зі словника `audio` на верхньому рівні. Запускає звук і не блокує наступну команду. |
| `camera` | `to: {x,y,zoom}` (0.75–2.5), `follow` (ID), `shake` (амплітуда у пікселях) або `reset:true`; плавні дії використовують `duration`. Стеження триває до іншого позиціонування камери. |
| `background`, `traffic` | Зареєстрований `id` і опціональне `weather` (`clear` або `rain`) / логічне `enabled`. |
| `custom` | `id, duration` і спеціальні поля зареєстрованого компонента. Послідовний інтерактивний кліп з `waitForCompletion: true` чекає на результат гри, а не на таймер. |

Для `move`, `transform` і `camera` можна задати `easing`: `smooth` (типово), `linear` або `out`. Одночасні дії можуть керувати різними властивостями того ж персонажа; якщо вони пишуть в одну властивість, перемагає пізніша команда. `direction` має бути `1` або `-1`.

Власне аудіо: `"audio":{"bell":"assets/audio/bell.wav"}`. Експортер перевіряє локальний файл і заміняє шлях вбудованим audio Data URI. Підтримуються MP3, WAV, Ogg, M4A, AAC, WebM; декодування залежить від браузера.
