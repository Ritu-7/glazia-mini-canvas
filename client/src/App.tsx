import { TopBar } from './components/layout/TopBar';
import { Toolbar } from './components/layout/Toolbar';
import { PropertiesPanel } from './components/layout/PropertiesPanel';
import { CanvasStage } from './components/canvas/CanvasStage';
import styles from './App.module.css';

export default function App() {
  return (
    <div className={styles.app}>
      <TopBar />
      <div className={styles.body}>
        <Toolbar />
        <main className={styles.canvasArea}>
          <div className={styles.canvasScroll}>
            <CanvasStage />
          </div>
        </main>
        <PropertiesPanel />
      </div>
    </div>
  );
}
