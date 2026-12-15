// Si un componente falla al pintar, en vez de dejar la pantalla en blanco se ofrece volver al inicio.
import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode; onReset: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="menu">
        <h2>Algo ha fallado</h2>
        <p>La pantalla no se ha podido dibujar. Puedes volver al inicio y seguir jugando.</p>
        <button className="primary" onClick={() => { this.setState({ failed: false }); this.props.onReset(); }}>Volver al inicio</button>
      </div>
    );
  }
}
