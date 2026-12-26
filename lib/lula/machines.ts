// Machines to take apart in Explore: what each piece is and does, and a couple
// of questions you can answer by looking.

export interface Machine {
  id: "drone" | "rover" | "turbine";
  name: string;
  line: string;
  parts: { id: string; name: string; text: string }[];
  quiz: { q: string; options: string[]; right: number; why: string }[];
}
export const MACHINES: Machine[] = [
  {
    id: "drone",
    name: "Drone",
    line: "Four motors, one brain, and a lot of math per second.",
    parts: [
      { id: "props", name: "Propellers", text: "They push air down, and the air pushes the drone up. Two spin one way and two spin the other, so the body doesn't twist." },
      { id: "motors", name: "Motors", text: "Each one can speed up or slow down on its own. To go forward, the back two spin faster and tip the drone." },
      { id: "brain", name: "Flight controller", text: "A small computer that feels every wobble and fixes it hundreds of times a second. Without it, you'd crash right away." },
      { id: "battery", name: "Battery", text: "Usually one of the heaviest parts. A bigger battery holds more energy, but the motors have to carry it." },
      { id: "camera", name: "Camera", text: "It hangs on a gimbal, a mount that tilts the opposite way from the drone so the picture stays level." },
      { id: "legs", name: "Landing legs", text: "They keep the camera off the ground and soak up the bump when you land." },
    ],
    quiz: [
      { q: "Why do two propellers spin the other way?", options: ["To look cool", "So the body doesn't twist", "To save paint"], right: 1, why: "Spinning one way pushes the body the other way. Two and two cancel out." },
      { q: "You swap in a huge battery. What's the catch?", options: ["It weighs more", "It's too quiet", "There isn't one"], right: 0, why: "More energy, but more weight to lift. Past a point, flights get shorter." },
    ],
  },
  {
    id: "rover",
    name: "Rover",
    line: "A science lab that drives itself where nobody can walk yet.",
    parts: [
      { id: "wheels", name: "Six wheels", text: "Metal, with ridges for grip. Rubber tires would crack in the cold on Mars." },
      { id: "rocker", name: "Rocker arms", text: "Bars that let each side tilt by itself, so all six wheels stay on the ground when it climbs over a rock." },
      { id: "mast", name: "Mast and cameras", text: "Two eyes set apart, like yours. Comparing the two pictures tells the rover how far away things are." },
      { id: "arm", name: "Robot arm", text: "Shoulder, elbow, wrist. It carries tools to drill and look at rock up close." },
      { id: "dish", name: "Antenna", text: "Talks to Earth. A signal takes about 3 to 22 minutes each way, so nobody can steer it live." },
      { id: "body", name: "Warm box", text: "The computers sit inside, kept warm. Nights on Mars can drop below −100 °F." },
    ],
    quiz: [
      { q: "Why can't someone on Earth drive it with a joystick?", options: ["The signal takes minutes to arrive", "It has no wheels", "It's against the rules"], right: 0, why: "By the time you saw the cliff, you'd have driven off it. So it plans short drives on its own." },
      { q: "What do two cameras give it that one can't?", options: ["Color", "Sound", "A sense of distance"], right: 2, why: "Each sees from a slightly different spot. The difference shows how far away something is." },
    ],
  },
  {
    id: "turbine",
    name: "Wind turbine",
    line: "Slow blades, fast generator, power for a whole neighborhood.",
    parts: [
      { id: "blades", name: "Blades", text: "Shaped like airplane wings. Wind moving across the curve pulls them around." },
      { id: "hub", name: "Hub", text: "Holds the blades and can turn each one to catch more wind, or less when it's storming." },
      { id: "gearbox", name: "Gearbox", text: "The blades turn slowly, about 10 to 20 times a minute. Gears trade that slow, strong turn for a fast one." },
      { id: "generator", name: "Generator", text: "Magnets spinning past coils of wire push electricity through them. A lot of power plants work the same way." },
      { id: "tower", name: "Tower", text: "Wind is usually faster and steadier up high. That's why the tower is so tall. There's a ladder inside." },
      { id: "vane", name: "Wind sensor", text: "Checks speed and direction so motors can turn the whole top to face the wind." },
    ],
    quiz: [
      { q: "What does the gearbox do?", options: ["Stores the wind", "Turns slow spinning into fast spinning", "Cools the blades"], right: 1, why: "Many generators need to spin fast. The blades are strong but slow, so gears trade one for the other." },
      { q: "Why build it so tall?", options: ["The view", "So it's closer to the sun", "Wind is steadier up high"], right: 2, why: "Trees and buildings slow the wind near the ground." },
    ],
  },
];
