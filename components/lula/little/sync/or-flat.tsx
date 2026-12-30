"use client";

import { Component } from "react";

interface Props {
  children: React.ReactNode;
  /** What to show in its place. */
  flat?: React.ReactNode;
  onBreak?: () => void;
}
/** If a 3D file never arrives, the page carries on with its flat pictures. */
export class OrFlat extends Component<Props, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() {
    return { broke: true };
  }
  componentDidCatch() {
    this.props.onBreak?.();
  }
  render() {
    return this.state.broke ? (this.props.flat ?? null) : this.props.children;
  }
}
