// Machines to take apart in Explore: what each piece is and does, a test you
// can run on it, and a couple of questions you can answer by looking.
//
// The tests use real formulas with made-up machines, rounded so a kid can
// check them. Nothing here is random: the same dials always give the same result.

export type Dials = Record<string, number>;
export type Dial =
  | { id: string; label: string; min: number; max: number; step: number; unit: string; start: number }
  | { id: string; label: string; options: string[]; start: number };
export interface Test {
  goal: string;
  /** What the button says. */
  go: string;
  seconds: number;
  dials: Dial[];
  read: (d: Dials) => { label: string; value: string }[];
  judge: (d: Dials) => { ok: boolean; text: string };
}
export interface Machine {
  id: "drone" | "rover" | "turbine" | "rocket" | "car";
  name: string;
  line: string;
  parts: { id: string; name: string; text: string }[];
  test: Test;
  quiz: { q: string; options: string[]; right: number; why: string }[];
}

/* Drone: lift goes up with the square of how fast the propellers spin. */
export const LOADS = [0, 0.5, 1];
export const droneFacts = (d: Dials) => {
  const push = 4.4 * (d.power / 100) ** 2;
  // Leaning spends some of the push on going forward.
  return { up: push * (d.way ? 0.94 : 1), weight: 1.4 + LOADS[d.load] };
};
/* Wind turbine: half × air density × area × speed cubed, times what the blades can catch. */
export const turbineFacts = (d: Dials) => {
  const grab = Math.max(0, 1 - d.angle / 40) ** 2;
  const on = d.wind >= 3;
  return { kw: on ? (0.5 * 1.225 * 5027 * 0.4 * grab * d.wind ** 3) / 1000 : 0, turns: on ? 1.4 * d.wind * Math.sqrt(grab) : 0 };
};
/* Rocket: the rocket equation, one stage at a time. */
export const CARGO = [3, 4.5, 7];
export const rocketFacts = (d: Dials) => {
  const c = CARGO[d.cargo];
  const kept = d.drop ? 0 : 8;
  return { speed: 3 * Math.log((130 + c) / (30 + c)) + 3.6 * Math.log((22 + c + kept) / (2 + c + kept)), tons: 130 + c };
};
/* Electric car: pushing air out of the way takes more energy the faster you go. */
export const carFacts = (d: Dials) => {
  const use = 137 + 0.0333 * (d.box ? 1.25 : 1) * d.speed ** 2;
  return { use, range: 75000 / use, hours: 300 / d.speed };
};
const n = (x: number, places = 0) => x.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });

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
    test: {
      goal: "Fly the big box forward without climbing or sinking.",
      go: "Take off",
      seconds: 5,
      dials: [
        { id: "power", label: "Motor speed", min: 30, max: 100, step: 1, unit: "%", start: 50 },
        { id: "load", label: "Box", options: ["None", "Small", "Big"], start: 0 },
        { id: "way", label: "Direction", options: ["Hover", "Forward"], start: 0 },
      ],
      read: (d) => {
        const f = droneFacts(d);
        return [{ label: "Push up", value: `${n(f.up, 2)} kg` }, { label: "Weight", value: `${n(f.weight, 2)} kg` }];
      },
      judge: (d) => {
        const { up, weight } = droneFacts(d);
        const off = up / weight - 1;
        if (off < -0.04) return { ok: false, text: `It can't stay up. It weighs ${n(weight, 1)} kg and the motors only lift ${n(up, 2)}. Speed them up.` };
        if (off > 0.04) return { ok: false, text: `Up it goes, and it won't stop climbing. It lifts ${n(up, 2)} kg but only weighs ${n(weight, 1)}. Ease off.` };
        if (d.load < 2) return { ok: false, text: "Nice and level. Now try it with the big box." };
        if (!d.way) return { ok: false, text: "Steady hover with the big box. Now send it forward. Watch what happens to the push." };
        return { ok: true, text: "Delivered. Leaning forward spends some of the push on moving, so it needs a little more speed than hovering. And twice the spin gives four times the push." };
      },
    },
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
    test: {
      goal: "Cross the rocks with all six wheels on the ground.",
      go: "Drive",
      seconds: 7,
      dials: [
        { id: "speed", label: "Speed", min: 1, max: 10, step: 1, unit: "", start: 8 },
        { id: "arms", label: "Rocker arms", options: ["Locked", "Free to tilt"], start: 0 },
      ],
      read: (d) => [{ label: "Grip on a rock", value: d.arms ? (d.speed <= 4 ? "All six wheels" : "Wheels bounce") : "Some wheels hang" }],
      judge: (d) => {
        if (!d.arms) return { ok: false, text: "Did you see wheels hanging in the air? With the arms locked, one rock lifts a whole side. Let them tilt." };
        if (d.speed > 4) return { ok: false, text: "The arms are doing their job, but at that speed the wheels bounce off every rock. Slow down." };
        return { ok: true, text: "All six stayed down the whole way. Real Mars rovers creep too: their top speed is about a tenth of a mile an hour. Nobody's there to flip one back over." };
      },
    },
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
    test: {
      goal: "The wind hits 20 meters a second. Keep the power between 1,700 and 2,100 kilowatts.",
      go: "Let it blow",
      seconds: 5,
      dials: [
        { id: "wind", label: "Wind", min: 0, max: 25, step: 1, unit: " m/s", start: 6 },
        { id: "angle", label: "Blades turned away", min: 0, max: 40, step: 1, unit: "°", start: 0 },
      ],
      read: (d) => {
        const f = turbineFacts(d);
        return [{ label: "Power", value: `${n(f.kw)} kW` }, { label: "Turns a minute", value: n(f.turns, 1) }];
      },
      judge: (d) => {
        const { kw } = turbineFacts(d);
        if (d.wind < 20) return { ok: false, text: `That's ${n(kw)} kilowatts in a ${d.wind} meter wind. Now turn the wind up to 20 and see how fast it grows.` };
        if (kw > 2100) return { ok: false, text: `${n(kw)} kilowatts would burn out the generator. Turn the blades away so they catch less.` };
        if (kw < 1700) return { ok: false, text: `Safe, but only ${n(kw)} kilowatts. You turned the blades away too far. Bring them back a little.` };
        return { ok: true, text: "Right in the range. Double the wind and you get eight times the power, so in a storm the job is letting most of it slip past." };
      },
    },
    quiz: [
      { q: "What does the gearbox do?", options: ["Stores the wind", "Turns slow spinning into fast spinning", "Cools the blades"], right: 1, why: "Many generators need to spin fast. The blades are strong but slow, so gears trade one for the other." },
      { q: "Why build it so tall?", options: ["The view", "So it's closer to the sun", "Wind is steadier up high"], right: 2, why: "Trees and buildings slow the wind near the ground." },
    ],
  },
  {
    id: "rocket",
    name: "Rocket",
    line: "Mostly fuel, built to throw parts of itself away.",
    parts: [
      { id: "engines", name: "Engines", text: "They burn fuel and throw hot gas out the bottom. The gas goes one way, so the rocket goes the other." },
      { id: "first", name: "First stage", text: "Mostly a giant fuel tank. Once it's empty it's just extra weight, so the rocket lets go of it." },
      { id: "fins", name: "Grid fins", text: "They steer the empty stage on its way back down, so it can land and fly again. Not every rocket has them." },
      { id: "second", name: "Second stage", text: "A smaller tank and one engine with a wide bell, made to work where there's almost no air." },
      { id: "cargo", name: "Satellite", text: "The whole reason for the trip, and only a few percent of what was sitting on the launch pad." },
      { id: "nose", name: "Nose cone", text: "Shields the satellite while the rocket punches through the air. Up high, it splits in two and falls away." },
    ],
    test: {
      goal: "Reach orbit. This rocket has to gain 9.4 kilometers a second.",
      go: "Launch",
      seconds: 9,
      dials: [
        { id: "cargo", label: "Satellite", options: ["3 tons", "4.5 tons", "7 tons"], start: 2 },
        { id: "drop", label: "Empty first stage", options: ["Hang on to it", "Let it go"], start: 0 },
      ],
      read: (d) => [{ label: "On the pad", value: `${n(rocketFacts(d).tons, 1)} tons` }, { label: "Of that, fuel", value: "120 tons" }],
      judge: (d) => {
        const { speed } = rocketFacts(d);
        const got = `You gained ${n(speed, 1)} and needed 9.4.`;
        if (!d.drop) return { ok: false, text: `${got} The second engine had to push 8 tons of empty tank. Let it go when it runs dry.` };
        if (speed < 9.4) return { ok: false, text: `${got} Dropping the stage helped, but the satellite is too heavy for this much fuel.` };
        return { ok: true, text: `Orbit. ${got} Every ton at the top costs many tons of fuel at the bottom, which is why satellites are built so light.` };
      },
    },
    quiz: [
      { q: "There's no air in space. What does the rocket push against?", options: ["The gas it throws out", "The ground", "Nothing, it floats up"], right: 0, why: "It throws gas one way and gets pushed the other. No air needed." },
      { q: "Why let go of the first stage?", options: ["It's too loud", "Empty, it's only extra weight", "To make it look good"], right: 1, why: "Less weight means the same fuel gives you more speed." },
    ],
  },
  {
    id: "car",
    name: "Electric car",
    line: "A battery on wheels, and a motor that can work backward.",
    parts: [
      { id: "battery", name: "Battery pack", text: "Rows of small cells in a flat box under the floor. It's the heaviest part, and keeping it low helps the car corner without tipping." },
      { id: "motor", name: "Motor", text: "Electricity makes a magnetic field that drags the middle around. It can push hard right from a stop, with no gears to shift." },
      { id: "inverter", name: "Inverter", text: "A battery pushes electricity one steady way. The motor needs it switching back and forth, so this box does the switching." },
      { id: "wheels", name: "Wheels and brakes", text: "Slow down, and the wheels turn the motor instead. It becomes a generator and puts some energy back in the battery." },
      { id: "port", name: "Charge port", text: "Where it plugs in. Fast chargers feed the battery directly. At home, a charger inside the car changes the wall's electricity first." },
      { id: "body", name: "Body", text: "Smooth, low and flat underneath. On the highway, a lot of the energy goes into pushing air out of the way." },
    ],
    test: {
      goal: "Drive 300 miles on one charge, in 6 hours or less.",
      go: "Hit the road",
      seconds: 6,
      dials: [
        { id: "speed", label: "Speed", min: 35, max: 80, step: 1, unit: " mph", start: 75 },
        { id: "box", label: "Roof box", options: ["Off", "On"], start: 1 },
      ],
      read: (d) => {
        const f = carFacts(d);
        return [{ label: "It can go", value: `${n(f.range)} miles` }, { label: "300 miles takes", value: `${n(f.hours, 1)} hours` }];
      },
      judge: (d) => {
        const f = carFacts(d);
        if (f.range < 300) return { ok: false, text: `Out of battery at ${n(Math.floor(f.range))} miles. ${d.box ? "The roof box catches the wind, and so does going fast." : "Going faster means shoving more air. Slow down a little."}` };
        if (f.hours > 6) return { ok: false, text: `You made it, but it took ${n(f.hours, 1)} hours. There's battery to spare, so speed up some.` };
        return { ok: true, text: `Made it, with ${n(Math.floor(f.range) - 300)} miles to spare. Go twice as fast and the air pushes back four times as hard.` };
      },
    },
    quiz: [
      { q: "Why put the battery under the floor?", options: ["To hide it", "Low weight keeps the car steady", "To warm your feet"], right: 1, why: "A car with its weight down low leans less in a turn and is harder to tip." },
      { q: "What happens to some of the energy when you slow down?", options: ["It goes back in the battery", "It turns into gas", "It makes the car lighter"], right: 0, why: "The wheels spin the motor, and the motor makes electricity. Regular brakes just turn it into heat." },
    ],
  },
];
export const startDials = (m: Machine): Dials => Object.fromEntries(m.test.dials.map((d) => [d.id, d.start]));
