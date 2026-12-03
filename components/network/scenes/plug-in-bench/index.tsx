"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Bluetooth, Lightbulb, Unplug, Wifi } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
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

export default function PlugInBenchScene({ brand, palette, config, onEvent }: SceneProps) {
  const set: BenchSet = config?.set === "creator" ? "creator" : "desk";
  const { title, intro, devices } = SETS[set];
  const { view, setView, support } = useSceneView();
  const [connections, setConnections] = useState<Record<string, Connection>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [hoveredPort, setHoveredPort] = useState<string | null>(null);
  // Each finished task, with its proof line in the values the learner had then.
  const [done, setDone] = useState<Record<string, string>>({});
  const [guess, setGuess] = useState<string | null>(null);
  // Devices that have earned the hint (a wrong try, or the Hint button).
  const [hinted, setHinted] = useState<Record<string, boolean>>({});

  // The three gear that want the two USB-A ports: one of them has to go without a cable.
  const usbDevices = devices.filter((d) => d.fits.includes("usba"));
  const usbNames = listOf(usbDevices.map(calledOf));

  const mark = (id: string, proof: string) => {
    if (done[id] !== undefined) return;
    setDone((d) => ({ ...d, [id]: proof }));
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
    const c = connections[id];
    if (c) {
      setMessage({ tone: "ok", text: d.why });
      return;
    }
    setMessage({ tone: "ok", text: COPY.panel.deviceIntro(d.role, d.why, d.deviceEnd ?? null) });
  };

  const onPort = (id: string) => {
    const port = PORTS.find((p) => p.id === id)!;
    if (!selected) {
      const holder = devices.find((d) => connections[d.id] === id);
      const info = PORT_INFO[port.type];
      setMessage({
        tone: "ok",
        text: COPY.panel.portInfo(info.name, info.shape, info.does, holder ? calledOf(holder) : null),
      });
      return;
    }
    const device = devices.find((d) => d.id === selected)!;
    if (connections[device.id] === id) return;
    const result = tryPlug(device, port, connections, devices);
    if (!result.ok) {
      // The reason says what's wrong with this port; from here on, the ports
      // that would work are lit for this device.
      setFlash(id);
      setHinted((h) => ({ ...h, [device.id]: true }));
      setMessage({ tone: "bad", text: result.reason });
      return;
    }
    setFlash(null);
    connect(device.id, port.id);
    setMessage({
      tone: "ok",
      text: device.direct
        ? COPY.panel.pluggedDirect(calledOf(device), PORT_INFO[port.type].does)
        : COPY.panel.cabled(device.label, PORT_INFO[port.type].name, PORT_INFO[port.type].does),
    });
  };

  const goWireless = () => {
    const device = devices.find((d) => d.id === selected);
    if (!device?.wireless) return;
    connect(device.id, device.wireless);
    setMessage({ tone: "ok", text: device.wirelessNote ?? "" });
  };

  const showHint = () => {
    const device = devices.find((d) => d.id === selected);
    if (!device) return;
    setHinted((h) => ({ ...h, [device.id]: true }));
    setFlash(null);
    setMessage({
      tone: "ok",
      text: openPortsFor(device, connections).length ? COPY.panel.hintLit : COPY.panel.hintNone(!!device.wireless),
    });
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
  const hint = !!selectedDevice && !!hinted[selectedDevice.id];
  const count = Object.keys(connections).length;

  // The guess shows until the USB-A ports have run out and all three are in;
  // then it shows whether they called it. Skipped guesses aren't offered late.
  const revealed = done["usb-short"] !== undefined;
  const answer = revealed ? COPY.predict.answer : null;

  const panel = (
    <>
      {(!revealed || guess) && (
        <PredictCard
          palette={palette}
          question={COPY.predict.question(usbNames)}
          options={PREDICT_OPTIONS}
          picked={guess}
          onPick={setGuess}
          answer={answer}
          explain={COPY.predict.explain[set]}
        />
      )}
      <PanelText palette={palette} title={selectedDevice ? selectedDevice.label : title}>
        {message ? (
          <p style={{ color: message.tone === "bad" ? palette.danger : palette.muted }}>{message.text}</p>
        ) : (
          <p>{intro}</p>
        )}
      </PanelText>
      {selectedDevice && (!hint || selectedDevice.wireless || connections[selectedDevice.id]) ? (
        <div className="flex flex-wrap gap-2">
          {!hint && (
            <SceneButton palette={palette} onClick={showHint}>
              <Lightbulb className="h-4 w-4" aria-hidden />
              {COPY.panel.hint}
            </SceneButton>
          )}
          {selectedDevice?.wireless && !connections[selectedDevice.id] && (
            <SceneButton palette={palette} onClick={goWireless}>
              {selectedDevice.wireless === "bluetooth" ? <Bluetooth className="h-4 w-4" aria-hidden /> : <Wifi className="h-4 w-4" aria-hidden />}
              {selectedDevice.wireless === "bluetooth" ? COPY.panel.pair : COPY.panel.joinWifi}
            </SceneButton>
          )}
          {selectedDevice && connections[selectedDevice.id] && (
            <SceneButton palette={palette} onClick={() => unplug(selectedDevice.id)}>
              <Unplug className="h-4 w-4" aria-hidden />
              {COPY.panel.disconnect}
            </SceneButton>
          )}
        </div>
      ) : null}
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.panel.count(count, devices.length)}
      </p>
    </>
  );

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

  const viewProps: BenchViewProps = {
    set,
    devices,
    connections,
    selected,
    hint,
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

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      panel={panel}
      tasks={tasks}
      share={share}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Bench3D {...viewProps} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3">
            {/* data-stage-hud: the stage keeps labels (and its framing) clear of this panel. */}
            <div
              data-stage-hud
              className="pointer-events-auto inline-block rounded-xl border px-2.5 py-2 backdrop-blur-md"
              style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)" }}
            >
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
          </div>
        </>
      ) : (
        <BenchFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
