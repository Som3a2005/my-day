// Cooking basics for each part of a meal. General kitchen steps, nothing personal. The plan always comes first.
const R = [
  ['Chicken in the oven', /chicken/i, /turkey/i, ['Heat the oven to 200 °C.', 'Dry the chicken. Rub it with lemon, salt, cumin and a spoon of oil.', 'Bake 25 to 30 minutes. Thick pieces need more.', 'Cut the thickest part: no pink, and the juice is clear.', 'Wait 5 minutes, then slice it.'], 35],
  ['Turkey', /turkey/i, null, ['Cut the turkey into thin pieces. Add salt and lemon.', 'Heat a pan with a spoon of oil.', 'Cook 4 to 5 minutes on each side.', 'Cut one piece: it must be white inside, with no pink.'], 15],
  ['Fish in the oven', /fish/i, null, ['Heat the oven to 200 °C.', 'Put the fish on baking paper. Add lemon, salt and a spoon of oil.', 'Bake 12 to 18 minutes.', 'It is ready when it breaks easily with a fork.'], 20],
  ['Kofta in the oven', /kofta/i, null, ['Mix minced meat with grated onion, parsley, salt and a little pepper.', 'Make fingers of the same size.', 'Bake at 200 °C for 20 minutes. Turn them once.', 'Cut one: no pink inside.'], 30],
  ['Rice', /\brice\b/i, null, ['Wash the rice until the water is clear.', 'For 1 cup of rice, use 1.5 cups of water and a pinch of salt.', 'When it boils, cover it and use the lowest heat for 15 minutes.', 'Turn off the heat. Wait 10 minutes, still covered.', 'To keep it: cool it fast, and put it in the fridge within 1 hour.'], 30],
  ['Pasta', /pasta/i, null, ['Boil a big pot of water with salt.', 'Add the pasta. Stir it in the first minute.', 'Cook the time on the bag. Taste one.', 'Take out the water. Add a small spoon of oil.'], 12],
  ['Potatoes', /potato/i, null, ['Cut them into small cubes of the same size.', 'Boil: 12 to 15 minutes in salted water, until a fork goes in easily.', 'Or oven: a little oil and salt, 200 °C for 30 minutes.'], 30],
  ['Zucchini and carrots', /zucchini|carrot|vegetable tray/i, null, ['Cut everything the same size. Carrots a little smaller.', 'Add salt and a little oil.', 'Oven at 200 °C for 30 minutes. Turn once in the middle.'], 35],
  ['Omelette', /omelette/i, null, ['Beat the eggs with a pinch of salt.', 'Heat a pan on low heat with very little oil.', 'Pour in the eggs. Wait until the sides are firm.', 'Add the cheese, fold it, and wait 1 more minute.'], 8],
  ['Eggs', /\beggs?\b/i, /omelette/i, ['Put the eggs in a pot and cover them with water.', 'When it boils, count 10 minutes for a hard egg.', 'Put them in cold water for 5 minutes. They peel easily.'], 16],
  ['Foul', /foul/i, null, ['Put the cooked foul in a small pot with 2 spoons of water.', 'Warm it on low heat for 5 minutes and stir.', 'Mash it a little with a fork.', 'Add only what your plan says for this day.'], 6],
  ['Lentil soup', /lentil/i, null, ['Wash 1 cup of yellow lentils.', 'Boil them with 5 cups of water, 1 onion, 1 carrot and 1 tomato.', 'Cook 25 minutes on low heat, until very soft.', 'Blend it. Add salt, cumin and lemon at the end.'], 35],
  ['Overnight oats', /overnight oats/i, null, ['Put the oats in a jar.', 'Add the milk and the honey. Stir.', 'Close it and leave it in the fridge for the night.', 'In the morning, add the banana. Eat it cold.'], 4],
  ['Oats bowl', /\boats\b/i, /overnight|suhoor/i, ['Put the yogurt or milk in a bowl.', 'Add the oats and stir. Wait 5 minutes, so they get soft.', 'Add the honey on top.'], 6],
  ['Salad', /salad/i, null, ['Wash the vegetables well.', 'Cut cucumber and tomato into small cubes.', 'Add lemon, a little salt and a small spoon of oil. Eat it fresh.'], 8],
  ['Tahina', /tahina/i, null, ['2 spoons of tahina, juice of half a lemon, a pinch of salt.', 'Add cold water slowly and stir, until it is smooth.'], 3],
  ['Tuna', /tuna/i, null, ['Open the can and take out the oil or water.', 'Break it with a fork. Add lemon.'], 3],
  ['Sandwich', /sandwich|cheese and (toast|bread)/i, null, ['Warm the bread for 1 minute.', 'Put the cheese inside, with cucumber if you like.', 'For the bag: close it well and keep it cool.'], 4],
  ['Soup', /\bsoup\b/i, /lentil/i, ['Cut 1 potato, 1 carrot and 1 zucchini.', 'Boil them in 4 cups of water with a pinch of salt for 20 minutes.', 'Blend it, or eat it with the pieces.'], 25],
];
export function recipes(m) { const t = `${m.name} ${(m.ingredients || []).join(' ')}`; return R.filter(([, yes, no]) => yes.test(t) && !(no && no.test(t))).map(([name, , , steps, min]) => ({ name, steps, min })); }
