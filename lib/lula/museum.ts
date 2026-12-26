// The gallery. Real people and dated facts, each one checkable; no made-up
// quotes and no made-up faces. A picture shows the thing, not the person.

export interface Exhibit {
  id: string;
  name: string;
  title: string;
  image?: string;
  /** Shown big when there's no picture. */
  year: string;
  color: string;
  story: string;
  think: string;
}
export const EXHIBITS: Exhibit[] = [
  { id: "lawson", name: "Jerry Lawson", title: "Swap the game, keep the console", year: "1976", color: "#FF6B4A", story: "Jerry Lawson was an engineer who led the team behind the Fairchild Channel F, the first home console with games on cartridges you could change. Before that, a console mostly played what was built into it.", think: "What do you own that got better because you can swap a part?" },
  { id: "west", name: "Dr. Gladys West", title: "The math under the map", image: "/images/block/v1/item-satellite.webp", year: "GPS", color: "#8EC5FF", story: "Gladys West was a mathematician at a Navy base in Virginia. She programmed computers to work out the exact shape of the Earth from satellite data. GPS needs a model like that to know where you are.", think: "The Earth isn't a perfect ball. Why would that matter to a map?" },
  { id: "johnson", name: "Katherine Johnson", title: "Check the computer", year: "1962", color: "#FFC93C", story: "Before John Glenn orbited the Earth in 1962, he asked for Katherine Johnson to check the computer's numbers by hand. She had already worked out the path for the first American in space, in 1961.", think: "When would you want a person to double-check a computer?" },
  { id: "brown", name: "Marie Van Brittan Brown", title: "Who's at the door?", image: "/images/block/v1/item-camera.webp", year: "1969", color: "#FF8FC0", story: "Marie Van Brittan Brown was a nurse in Queens, New York. She and her husband Albert designed a home security system with a camera, a monitor and a two-way microphone. They got the patent in 1969.", think: "She built it because she didn't feel safe at home. What problem near you needs somebody to fix it?" },
  { id: "dean", name: "Mark Dean", title: "Plug it in, and it works", image: "/images/block/v1/item-server-rack.webp", year: "PC", color: "#19C3A6", story: "Mark Dean is a computer engineer who worked on the first IBM PC. He helped invent the system that let you plug in things like printers and disk drives, and later led a team that built a one-gigahertz chip.", think: "What would a computer be like if nothing could plug into it?" },
  { id: "thomas", name: "Valerie Thomas", title: "Pictures you could reach for", image: "/images/block/v1/item-satellite-dish.webp", year: "1980", color: "#6F9BFF", story: "At NASA, Valerie Thomas worked on the picture data from Landsat, the first satellites built to photograph the Earth's land. In 1980 she patented the illusion transmitter, which uses curved mirrors to make an image look like it's floating in front of you.", think: "What would you use a floating picture for?" },
  { id: "morgan", name: "Garrett Morgan", title: "The signal between stop and go", image: "/images/block/v1/sprite-car.webp", year: "1923", color: "#FFC93C", story: "Garrett Morgan patented a traffic signal in 1923 with a third position. It stopped everyone for a moment before traffic changed direction, a job the yellow light does today.", think: "Where else would a pause make things safer?" },
];
