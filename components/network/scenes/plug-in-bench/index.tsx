"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Bluetooth, Unplug, Wifi } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
import type { SceneProps } from "../theme";
import { BenchFlat } from "./view-flat";
import { PortMap } from "./port-map";
import { PORTS, PORT_INFO, SETS, calledOf, openPortsFor, tryPlug, type BenchSet, type Connection, type Device } from "./model";
import { COPY, SHARE } from "./copy";

const Bench3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface BenchViewProps {
  set: BenchSet;
  devices: Device[];
  connections: Record<string, Connection>;
  selected: string | null;
  /**
   * Light the ports the picked device fits. Off when a device is first
   * picked, so the member has to read the plug and the port; on after a wrong
   * try with that device, or the Hint button.
   */
  hint: boolean;
  /** The prove-it round: no ports light up and no "fits" labels show. */
  proving: boolean;
  flash: string | null;
  hoveredPort: string | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onDevice: (id: string) => void;
  onPort: (id: string) => void;
  onHoverPort: (id: string | null) => void;
  onMiss: () => void;
}

/** "keyboard, printer and flash drive" */
function listOf(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const WIRELESS_NAME = { bluetooth: "Bluetooth", wifi: "Wi-Fi" } as const;
const PREDICT_OPTIONS = [...COPY.predict.options];

/** Wrong tries with one device before the ports it fits light up by themselves. */
const LIGHT_AFTER = 3;

export default function PlugInBenchScene({ brand, palette, config, onEvent }: SceneProps) {
  const set: BenchSet = config?.set === "creator" ? "creator" : "desk";
  const { title, intro, devices } = SETS[set];
  const { view, setView, support } = useSceneView();
  const [connections, setConnections] = useState<Record<string, Connection>>({});
  const [selected, setSelected] = useState<string | null>(null);
  // Reference text for the panel: what the picked device or a tapped port is.
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const said = useRef(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [hoveredPort, setHoveredPort] = useState<string | null>(null);
  // Each finished task, with its proof line in the values the learner had then.
  const [done, setDone] = useState<Record<string, string>>({});
  const [guess, setGuess] = useState<string | null>(null);
  // Devices whose ports are lit: three wrong tries with it, or "Show me".
  const [hinted, setHinted] = useState<Record<string, boolean>>({});
  // Wrong-shaped tries, per device and in all.
  const [wrongs, setWrongs] = useState<Record<string, number>>({});
  const [wrongTotal, setWrongTotal] = useState(0);
  // "I know this. Prove it": the whole set, no ports lit, no fit labels.
  const [proving, setProving] = useState(false);
  const [proved, setProved] = useState(false);

  const say = (tone: SceneNotice["tone"], text: string) => {
    said.current += 1;
    setNotice({ id: said.current, tone, text });
  };

  // The three gear that want the two USB-A ports: one of them has to go without a cable.
  const usbDevices = devices.filter((d) => d.fits.includes("usba"));
  const usbNames = listOf(usbDevices.map(calledOf));

  const mark = (id: string, proof: string) => {
    if (done[id] !== undefined) return;
    const line = proving ? COPY.proofs.proved(proof) + (id === "all" ? COPY.proofs.tries(wrongTotal) : "") : proof;
    setDone((d) => ({ ...d, [id]: line }));
    onEvent?.({ type: "task", id });
  };

  const isWireless = (c: Connection | undefined): c is "bluetooth" | "wifi" => c === "bluetooth" || c === "wifi";

  const connect = (deviceId: string, to: Connection) => {
    const next = { ...connections, [deviceId]: to };
    setConnections(next);
    setSelected(null);
    if (set === "desk" && deviceId === "monitor" && !isWireless(to)) {
      mark("monitor", COPY.proofs.monitor(PORTS.find((p) => p.id === to)?.label ?? to));
    }
    if (set === "creator" && ["webcam", "mic"].every((id) => next[id]) && next.router === "ethernet") {
      mark("live", COPY.proofs.live);
    }
    if (usbDevices.every((d) => next[d.id])) {
      const away = usbDevices.filter((d) => isWireless(next[d.id]));
      const wired = usbDevices.filter((d) => !isWireless(next[d.id]));
      mark(
        "usb-short",
        COPY.proofs.usbShort(
          listOf(away.map((d) => COPY.proofs.on(calledOf(d), WIRELESS_NAME[next[d.id] as "bluetooth" | "wifi"]))),
          listOf(wired.map(calledOf)),
          wired.length
        )
      );
    }
    if (devices.every((d) => next[d.id])) {
      const away = devices.filter((d) => isWireless(next[d.id]));
      mark(
        "all",
        COPY.proofs.all(
          devices.length,
          devices.length - away.length,
          listOf(away.map((d) => COPY.proofs.over(calledOf(d), WIRELESS_NAME[next[d.id] as "bluetooth" | "wifi"])))
        )
      );
      setProving(false);
    }
  };

  const onDevice = (id: string) => {
    setFlash(null);
    const d = devices.find((x) => x.id === id)!;
    if (selected === id) {
      setSelected(null);
      setMessage(null);
      return;
    }
    setSelected(id);
    setMessage(connections[id] ? d.why : COPY.panel.deviceIntro(d.role, d.why, d.deviceEnd ?? null));
  };

  const onPort = (id: string) => {
    const port = PORTS.find((p) => p.id === id)!;
    if (!selected) {
      const holder = devices.find((d) => connections[d.id] === id);
      const info = PORT_INFO[port.type];
      const text = COPY.panel.portInfo(info.name, info.shape, info.does, holder ? calledOf(holder) : null);
      setMessage(text);
      say("info", text);
      return;
    }
    const device = devices.find((d) => d.id === selected)!;
    if (connections[device.id] === id) return;
    if (!device.fits.includes(port.type)) {
      // Say how the plug and the port differ, not which port is right. Only
      // after the third wrong try with this device do its ports light up.
      setFlash(id);
      const n = (wrongs[device.id] ?? 0) + 1;
      setWrongs((w) => ({ ...w, [device.id]: n }));
      setWrongTotal((t) => t + 1);
      const plug = PORT_INFO[device.fits[0]].shape;
      const text = COPY.notices.shape(calledOf(device), plug, PORT_INFO[port.type].name, PORT_INFO[port.type].shape);
      const light = !proving && n >= LIGHT_AFTER && !hinted[device.id];
      if (light) setHinted((h) => ({ ...h, [device.id]: true }));
      say("wrong", light ? text + COPY.notices.lit : text);
      return;
    }
    const result = tryPlug(device, port, connections, devices);
    if (!result.ok) {
      setFlash(id);
      say("wrong", result.reason);
      return;
    }
    setFlash(null);
    connect(device.id, port.id);
    setMessage(null);
    say(
      "ok",
      device.direct
        ? COPY.panel.pluggedDirect(calledOf(device), PORT_INFO[port.type].does)
        : COPY.panel.cabled(device.label, PORT_INFO[port.type].name, PORT_INFO[port.type].does)
    );
  };

  const goWireless = () => {
    const device = devices.find((d) => d.id === selected);
    if (!device?.wireless) return;
    connect(device.id, device.wireless);
    setMessage(null);
    say("ok", device.wirelessNote ?? "");
  };

  // "Show me": light the ports the picked device fits, or pick the next device to connect.
  const showMe = () => {
    const device = devices.find((d) => d.id === selected) ?? devices.find((d) => !connections[d.id]);
    if (!device) return say("info", COPY.prompt.done);
    if (device.id !== selected) {
      setSelected(device.id);
      setMessage(COPY.panel.deviceIntro(device.role, device.why, device.deviceEnd ?? null));
      return say("info", COPY.notices.pick(calledOf(device)));
    }
    setHinted((h) => ({ ...h, [device.id]: true }));
    setFlash(null);
    say("info", openPortsFor(device, connections).length ? COPY.panel.hintLit : COPY.panel.hintNone(!!device.wireless));
  };

  const startProve = () => {
    setProving(true);
    setProved(true);
    setSelected(null);
    setMessage(null);
    setFlash(null);
    setWrongTotal(0);
    say("info", COPY.notices.prove(devices.length));
  };

  const unplug = (id: string) => {
    setConnections((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
    setSelected(null);
    setMessage(null);
  };

  const selectedDevice = devices.find((d) => d.id === selected) ?? null;
  const hint = !proving && !!selectedDevice && !!hinted[selectedDevice.id];
  const count = Object.keys(connections).length;

  // The guess shows once two USB-A gear are plugged in (the ports are about
  // to run out), and stays to say whether they called it. If the squeeze was
  // solved before the guess, the card gives the answer instead.
  const revealed = done["usb-short"] !== undefined;
  const answer = revealed ? COPY.predict.answer : null;
  const usbIn = usbDevices.filter((d) => connections[d.id] && !isWireless(connections[d.id])).length;
  const predict =
    !proved && (usbIn >= 2 || revealed) ? (
      <PredictCard
        palette={palette}
        question={COPY.predict.question(usbNames)}
        options={PREDICT_OPTIONS}
        picked={guess}
        onPick={setGuess}
        answer={answer}
        explain={COPY.predict.explain[set]}
        missed={revealed && !guess}
      />
    ) : null;

  const panel = (
    <>
      <PanelText palette={palette} title={selectedDevice ? selectedDevice.label : title}>
        <p>{message ?? intro}</p>
      </PanelText>
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.panel.count(count, devices.length)}
      </p>
    </>
  );

  // What the picked device can do besides a port: go wireless, or come out.
  const deviceButtons = selectedDevice ? (
    <>
      {selectedDevice.wireless && !connections[selectedDevice.id] && (
        <SceneButton palette={palette} onClick={goWireless}>
          {selectedDevice.wireless === "bluetooth" ? <Bluetooth className="h-4 w-4" aria-hidden /> : <Wifi className="h-4 w-4" aria-hidden />}
          {selectedDevice.wireless === "bluetooth" ? COPY.panel.pair : COPY.panel.joinWifi}
        </SceneButton>
      )}
      {connections[selectedDevice.id] && (
        <SceneButton palette={palette} onClick={() => unplug(selectedDevice.id)}>
          <Unplug className="h-4 w-4" aria-hidden />
          {COPY.panel.disconnect}
        </SceneButton>
      )}
    </>
  ) : null;

  const task = (id: string, label: string, extra?: string | null): SceneTask => ({
    id,
    label,
    done: done[id] !== undefined,
    proof: done[id] === undefined ? undefined : [done[id], extra].filter(Boolean).join(" "),
  });
  // Desk: a picture, then the USB-A squeeze, then the whole desk. Streaming:
  // stream-ready first (the mic and the internet stay wired), then the squeeze
  // that sends the controller to Bluetooth, then everything.
  const tasks: SceneTask[] = [
    set === "creator" ? task("live", COPY.tasks.live) : task("monitor", COPY.tasks.monitor),
    task("usb-short", COPY.tasks.usbShort(usbNames), predictionProof(PREDICT_OPTIONS, guess, answer)),
    task("all", COPY.tasks.all(devices.length)),
  ];

  // The result card: how it all got connected, in the learner's own numbers.
  const wirelessCount = devices.filter((d) => isWireless(connections[d.id])).length;
  const cabledCount = devices.filter((d) => connections[d.id] && !isWireless(connections[d.id])).length;
  const share =
    set === "creator" && connections.router === "ethernet"
      ? { headline: SHARE.live, detail: SHARE.liveDetail(cabledCount, wirelessCount) }
      : { headline: SHARE.all(devices.length), detail: SHARE.detail(cabledCount, wirelessCount) };

  const allIn = count === devices.length;
  const prompt = proving
    ? COPY.prompt.prove(devices.length)
    : allIn && !selectedDevice
      ? COPY.prompt.done
      : !selectedDevice
        ? COPY.prompt.start
        : connections[selectedDevice.id]
          ? COPY.prompt.connected
          : selectedDevice.wireless
            ? COPY.prompt.portOrAir(calledOf(selectedDevice))
            : COPY.prompt.port(calledOf(selectedDevice));

  const viewProps: BenchViewProps = {
    set,
    devices,
    connections,
    selected,
    hint,
    proving,
    flash,
    hoveredPort,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onDevice,
    onPort,
    onHoverPort: setHoveredPort,
    onMiss: () => {
      setSelected(null);
      setFlash(null);
    },
  };

  // On the stage in 3D: the port map as one row (it scrolls sideways on a
  // phone), then what the picked device can do. The Diagram has its own map.
  const in3D = view === "3d" && support.ready;
  const actions =
    in3D || deviceButtons ? (
      <>
        {in3D && (
          <div className="min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
            <PortMap
              palette={palette}
              devices={devices}
              connections={connections}
              flash={flash}
              hovered={hoveredPort}
              armed={!!selected}
              fits={hint ? selectedDevice?.fits ?? null : null}
              selectedId={selected}
              onPort={onPort}
              onHover={setHoveredPort}
              compact
            />
          </div>
        )}
        {deviceButtons}
      </>
    ) : null;

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      why={COPY.why}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={proving ? null : { onShow: showMe }}
      takeaway={COPY.takeaway}
      proveIt={{ onStart: startProve }}
      panel={panel}
      tasks={tasks}
      share={share}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Bench3D {...viewProps} /> : <BenchFlat {...viewProps} />}
    </SceneFrame>
  );
}
