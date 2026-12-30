// PARAXITICAL — the shops' drawings, one for each kind of armour (December 30, Ofek), and the apothecary's two. They stand on the shop's tabs instead of words and
// never change, whatever is sold or worn. All in one hand: worn gold (a: lit, b: in the shade), dark lines, on a 64 x 64 sheet.
const draw = (body) => `<svg viewBox="0 0 64 64" class="gicon" aria-hidden="true">${body}</svg>`;
const a = (d) => `<path class="a" d="${d}"/>`, b = (d) => `<path class="b" d="${d}"/>`, cut = (d) => `<path class="cut" d="${d}"/>`, line = (d) => `<path class="ln" d="${d}"/>`;

export const GEAR_ICON = {
  // a round bottle with wax over its cork
  potion: draw(a('M26 8 H38 V22 Q52 28 52 42 Q52 60 32 60 Q12 60 12 42 Q12 28 26 22 Z') + b('M32 8 H38 V22 Q52 28 52 42 Q52 60 32 60 Z') + cut('M16 42 Q24 37 32 42 Q40 47 48 42 Q48 56 32 56 Q16 56 16 42 Z') + line('M24 8 H40 M26 15 H38 M24 22 H40')),
  // a cord round a neck, and a nail and a tooth on it
  charm: draw(line('M12 6 Q14 30 32 36 Q50 30 52 6') + a('M27 33 H37 L36 40 L32 60 L28 40 Z') + b('M32 33 H37 L36 40 L32 60 Z') + a('M17 26 L25 31 Q23 42 17 46 Q14 36 17 26 Z') + b('M47 26 L39 31 Q41 42 47 46 Q50 36 47 26 Z') + line('M27 33 H37 M28 40 H36'))
    .replace('<path class="ln"', '<path class="cord"'),
  // a great helm from the front: the slit for the eyes, the ridge, the holes for breath
  head: draw(a('M13 23 Q14 6 32 5 Q50 6 51 23 L50 50 Q42 58 32 60 Q22 58 14 50 Z') + b('M32 5 Q50 6 51 23 L50 50 Q42 58 32 60 Z') + cut('M16 25 H29.5 V30.5 H17 Z M34.5 25 H48 L47 30.5 H34.5 Z')
    + line('M32 5 V60 M13.4 21 Q32 17 50.6 21 M14 35 Q32 38 50 35') + cut('M20 42 h3 v3 h-3 Z M25.5 43 h3 v3 h-3 Z M20 48 h3 v3 h-3 Z M25.5 49 h3 v3 h-3 Z M35.5 43 h3 v3 h-3 Z M41 42 h3 v3 h-3 Z M35.5 49 h3 v3 h-3 Z M41 48 h3 v3 h-3 Z')),
  // a dark body, and on its shoulders the plates
  shoulders: draw('<path class="body" d="M32 4 a9 10.5 0 0 1 5 19 v5 q9 2 13 6 v26 h-36 v-26 q4 -4 13 -6 v-5 a9 10.5 0 0 1 5 -19 Z"/>'
    + a('M25 27 Q9 25 4 40 L3 50 Q10 47 18 48 L21 38 Z') + b('M39 27 Q55 25 60 40 L61 50 Q54 47 46 48 L43 38 Z') + line('M23 32.5 Q10 31 5.5 41 M21 38.5 Q11 37 4 46 M41 32.5 Q54 31 58.5 41 M43 38.5 Q53 37 60 46')),
  // a breastplate: neck, arms, the ridge down its middle, the skirt of plates
  chest: draw(a('M20 6 Q32 17 44 6 L53 12 Q48 22 50 31 L45 44 L50 59 H14 L19 44 L14 31 Q16 22 11 12 Z') + b('M32 11.5 Q39 11 44 6 L53 12 Q48 22 50 31 L45 44 L50 59 H32 Z')
    + line('M32 12 V44 M19 44 H45 M17 51 H47 M26 44 L23.5 59 M38 44 L40.5 59 M15 32 Q24 38 32 33 Q40 38 49 32')),
  // two legs in plate, with a belt and round knees
  legs: draw(a('M15 5 H49 L52 32 L47 60 H36 L34 25 H30 L28 60 H17 L12 32 Z') + b('M49 5 L52 32 L47 60 H36 L34 25 H32 V5 Z') + '<circle class="a" cx="21" cy="36" r="7.4"/><circle class="b" cx="43" cy="36" r="7.4"/>'
    + line('M14.5 12 H49.5 M21 28.6 a7.4 7.4 0 1 1 -0.1 0 Z M43 28.6 a7.4 7.4 0 1 1 -0.1 0 Z M22 46 V59 M42 46 V59 M14 22 L29 24 M50 22 L35 24')),
  // one iron boot from the side, its foot in bands
  feet: draw(a('M17 5 H40 L38 34 Q44 38 54 42 Q61 46 61 56 H15 Q13 46 17 36 Z') + b('M15 49 H60 Q61 52 61 56 H15 Q14.4 52 15 49 Z') + line('M16.5 12 H39.5 M17 36 Q28 30 38 34 M32 48 Q31 40 38 34 M41 48 Q40 42 45.5 38 M50 48 Q49 44 53 41.6 M15 49 H60 M28 12 V32')),
  // a knight's shield, and the cross on it
  shield: draw(a('M8 8 Q32 2 56 8 V28 Q54 48 32 61 Q10 48 8 28 Z') + b('M32 5 Q45 5 56 8 V28 Q54 48 32 61 Z') + cut('M28.5 9 H35.5 V22 H51 V29 H35.5 V53 L32 55.5 L28.5 53 V29 H13 V22 H28.5 Z') + line('M8 8 Q32 2 56 8 V28 Q54 48 32 61 Q10 48 8 28 Z')),
};
