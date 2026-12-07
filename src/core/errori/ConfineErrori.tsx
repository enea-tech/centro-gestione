import { Component, type ReactNode } from 'react';
import { Pulsante } from '@/ui/Pulsante';

type Props = { children: ReactNode };
type Stato = { errore: boolean };

/** Se una schermata si rompe, mostra un messaggio con "Riprova" invece di una pagina bianca. */
export class ConfineErrori extends Component<Props, Stato> {
  state: Stato = { errore: false };

  static getDerivedStateFromError(): Stato {
    return { errore: true };
  }

  componentDidCatch(errore: unknown) {
    console.error(errore);
  }

  render() {
    if (!this.state.errore) return this.props.children;
    return (
      <div
        role="alert"
        className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6"
      >
        <h1 className="text-xl font-semibold">Qualcosa è andato storto</h1>
        <p className="text-tenue">Non hai perso dati salvati. Prova a ricaricare la schermata.</p>
        <Pulsante onClick={() => this.setState({ errore: false })}>Riprova</Pulsante>
        <Pulsante variante="secondario" onClick={() => window.location.reload()}>
          Ricarica l'app
        </Pulsante>
      </div>
    );
  }
}
