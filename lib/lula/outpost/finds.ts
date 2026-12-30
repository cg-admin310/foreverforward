// Things to come across on the planet. The place is made up. The science isn't.

export interface Find {
  id: string;
  x: number;
  z: number;
  name: string;
  text: string;
}
export const FINDS: Find[] = [
  { id: "moons", x: 60, z: -40, name: "Two moons", text: "Earth's moon pulls on the ocean and makes the tides. Tessel has two moons, so its tides would be a mix of two pulls: huge when the moons line up, small when they don't." },
  { id: "crystal", x: -46, z: -128, name: "Crystal field", text: "Crystals get flat sides because their atoms stack in a repeating pattern, like bricks. Salt does it too. Look at a grain up close: it's a tiny cube." },
  { id: "rings", x: 150, z: -30, name: "Ring view", text: "Those rings look solid, but they aren't. Saturn's rings are billions of pieces of ice and rock, some as small as sand, some as big as a house, all in orbit." },
  { id: "shore", x: -122, z: 128, name: "Lake shore", text: "People look for water first when they study other worlds. Every living thing we know of needs it." },
  { id: "glow", x: 40, z: 118, name: "Glow grove", text: "Living things can make their own light. Fireflies do it, and so do many animals in the deep sea. It's called bioluminescence." },
  { id: "wind", x: -140, z: -10, name: "Wind-cut rock", text: "Wind carries sand, and sand grinds stone. Give it enough years and it carves arches. That's erosion, and it happens on Mars too." },
  { id: "air", x: 60, z: -214, name: "Thin air", text: "Terraforming means changing a planet so people can live there. Nobody has done it yet. On Mars, the air is so thin that you'd need a suit to breathe." },
  { id: "dust", x: 150, z: 128, name: "Dust line", text: "Dust on solar panels blocks light. Rovers on Mars have lost power that way, and more than once the wind cleaned them off for free." },
];
export const FIND_R = 5;
