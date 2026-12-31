"use client";

import { Component, type ReactNode } from "react";

/** If a model can't load, something else stands in, and the game goes on. */
export class StandIn extends Component<{ instead: ReactNode; children: ReactNode }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() {
    return { broke: true };
  }
  render() {
    return this.state.broke ? this.props.instead : this.props.children;
  }
}
