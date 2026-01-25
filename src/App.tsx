import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import FolderSelect from './components/FolderSelect';
import Preview from './components/Preview';
import ConfirmationModal from './components/ConfirmationModal';
import ExecutionScreen from './components/ExecutionScreen';
import Summary from './components/Summary';
import Settings from './components/Settings';
import { AppScreen, FileItem, ScanResult, SnapResult } from './types';
import { ThemeProvider } from './contexts/ThemeContext';
import './index.css';

function App() {
  const [screen, setScreen] = useState<AppScreen>('SELECT_FOLDER');

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [selectedItems, setSelectedItems] = useState<FileItem[]>([]);
  const [snapResult, setSnapResult] = useState<SnapResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);


  const handleFolderSelected = async (path: string) => {

    try {
      const result: ScanResult = await invoke('scan_directory', { path });
      setScanResult(result);

      // Select random half
      const selected: FileItem[] = await invoke('select_random_half', {
        items: result.eligible_items
      });
      setSelectedItems(selected);

      setScreen('PREVIEW');
    } catch (err) {
      alert(`Error: ${err}`);
    }
  };

  const handlePreviewConfirm = () => {
    setShowConfirmModal(true);
  };

  const handlePreviewCancel = () => {
    setScreen('SELECT_FOLDER');
    setScanResult(null);
    setSelectedItems([]);
  };

  const handleConfirmationConfirm = async () => {
    setShowConfirmModal(false);
    setScreen('EXECUTING');

    try {
      const paths = selectedItems.map(item => item.path);
      const result: SnapResult = await invoke('execute_snap', { paths });
      setSnapResult(result);
      setScreen('SUMMARY');
    } catch (err) {
      alert(`Error: ${err}`);
      setScreen('PREVIEW');
    }
  };

  const handleConfirmationCancel = () => {
    setShowConfirmModal(false);
  };

  const handleReset = () => {
    setScreen('SELECT_FOLDER');
    setScanResult(null);
    setSelectedItems([]);
    setSnapResult(null);
  };

  const handleOpenSettings = () => {
    setScreen('SETTINGS');
  };

  const handleCloseSettings = () => {
    setScreen('SELECT_FOLDER');
  };

  // Render appropriate screen
  const renderScreen = () => {
    if (screen === 'SETTINGS') {
      return <Settings onClose={handleCloseSettings} />;
    }

    if (screen === 'SELECT_FOLDER') {
      return <FolderSelect onFolderSelected={handleFolderSelected} onOpenSettings={handleOpenSettings} />;
    }

    if (screen === 'PREVIEW' && scanResult) {
      return (
        <>
          <Preview
            scanResult={scanResult}
            selectedItems={selectedItems}
            onConfirm={handlePreviewConfirm}
            onCancel={handlePreviewCancel}
          />
          {showConfirmModal && (
            <ConfirmationModal
              itemCount={selectedItems.length}
              onConfirm={handleConfirmationConfirm}
              onCancel={handleConfirmationCancel}
            />
          )}
        </>
      );
    }

    if (screen === 'EXECUTING') {
      return <ExecutionScreen />;
    }

    if (screen === 'SUMMARY' && snapResult) {
      return <Summary result={snapResult} onReset={handleReset} />;
    }

    return null;
  };

  return (
    <ThemeProvider>
      {renderScreen()}
    </ThemeProvider>
  );
}

export default App;
