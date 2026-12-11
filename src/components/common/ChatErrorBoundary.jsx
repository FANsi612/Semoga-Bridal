import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * ChatErrorBoundary
 * Komponen Error Boundary untuk mengisolasi unhandled runtime error pada modul chat obrolan
 * Memastikan jika terjadi payload error / render error, hanya area chat yang menampilkan fallback,
 * tanpa menyebabkan crash / blank page pada seluruh dashboard admin atau aplikasi.
 */
export default class ChatErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ChatErrorBoundary] Unhandled error caught in Chat component:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#FAF8F5] rounded-2xl border border-amber-200 m-3 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
          <h4 className="font-serif text-sm font-bold text-slate-800">
            Terjadi Kendala Memuat Obrolan
          </h4>
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
            Pesan obrolan sedang mengalami gangguan saat merender. Anda dapat memuat ulang komponen diskusi ini.
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-4 py-2 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] text-xs font-bold transition flex items-center space-x-1.5 shadow"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang Diskusi</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
