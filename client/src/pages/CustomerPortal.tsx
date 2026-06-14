import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Printer, ChevronRight, Minus, Plus, CheckCircle2, LayoutDashboard, Loader2 } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import TechSelector from '../components/TechSelector';
import MaterialSelector from '../components/MaterialSelector';
import QuoteCard from '../components/QuoteCard';
import OrderForm from '../components/OrderForm';

interface Technology {
  id: number;
  name: string;
  description: string;
  lead_time_days: number;
  enabled: number;
  materials: Material[];
  pricing: PricingRule;
}

interface Material {
  id: number;
  technology_id: number;
  name: string;
  description: string;
  color_hex: string;
  price_multiplier: number;
  density_g_cm3: number;
  enabled: number;
}

interface PricingRule {
  id: number;
  technology_id: number;
  base_price: number;
  price_per_cm3: number;
  price_per_cm2: number;
  minimum_price: number;
  markup_percent: number;
}

interface ParseResult {
  volume_cm3: number;
  surface_area_cm2: number;
  bounding_box: { x: number; y: number; z: number };
  triangle_count: number;
}

interface QuoteBreakdown {
  base_price: number;
  volume_cost: number;
  surface_cost: number;
  subtotal: number;
  material_multiplier: number;
  markup_amount: number;
  unit_price: number;
  total_price: number;
}

type Step = 'upload' | 'configure' | 'quote' | 'success';

export default function CustomerPortal() {
  const [technologies, setTechnologies] = useState<Technology[]>([]);
  const [loadingTechs, setLoadingTechs] = useState(true);

  // File state
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [filePath, setFilePath] = useState<string>('');
  const [originalFilename, setOriginalFilename] = useState<string>('');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);

  // Configuration state
  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Quote state
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Order state
  const [orderId, setOrderId] = useState<number | null>(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/technologies')
      .then(r => r.json())
      .then(data => {
        setTechnologies(Array.isArray(data) ? data : []);
        setLoadingTechs(false);
      })
      .catch(() => setLoadingTechs(false));
  }, []);

  // Get selected technology and its materials
  const selectedTech = technologies.find(t => t.id === selectedTechId) ?? null;
  const availableMaterials = selectedTech?.materials ?? [];
  const selectedMaterial = availableMaterials.find(m => m.id === selectedMaterialId) ?? null;

  // When technology changes, reset material
  const handleTechSelect = (techId: number) => {
    setSelectedTechId(techId);
    setSelectedMaterialId(null);
    setQuote(null);
    setQuoteError(null);
  };

  // Fetch quote whenever all required inputs are set
  useEffect(() => {
    if (!parseResult || !selectedTechId || !selectedMaterialId || !filePath) {
      setQuote(null);
      return;
    }

    const fetchQuote = async () => {
      setQuoteLoading(true);
      setQuoteError(null);

      try {
        const formData = new FormData();

        // Re-use the already-uploaded file via its path info
        // We need to re-upload or reuse... let's use the existing file info
        // by submitting the data we already have

        // Since we need a fresh quote calculation with the new material/tech,
        // we'll call the quote endpoint with the existing file if we have the file object,
        // otherwise fall back to local calculation

        if (currentFile) {
          formData.append('file', currentFile);
          formData.append('technology_id', String(selectedTechId));
          formData.append('material_id', String(selectedMaterialId));
          formData.append('quantity', String(quantity));

          const res = await fetch('/api/quote', {
            method: 'POST',
            body: formData,
          });

          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Failed to get quote');
          }

          const data = await res.json();
          setQuote(data.quote);
          setFilePath(data.file_path);
          setOriginalFilename(data.original_filename);
          setParseResult(data.parse_result);
        }
      } catch (err: any) {
        setQuoteError(err.message);
      } finally {
        setQuoteLoading(false);
      }
    };

    fetchQuote();
  }, [selectedTechId, selectedMaterialId, quantity]);

  const handleFileAnalyzed = (
    file: File,
    fp: string,
    origName: string,
    pr: ParseResult
  ) => {
    setCurrentFile(file);
    setFilePath(fp);
    setOriginalFilename(origName);
    setParseResult(pr);
    setQuote(null);
  };

  const handleFileRemoved = () => {
    setCurrentFile(null);
    setFilePath('');
    setOriginalFilename('');
    setParseResult(null);
    setQuote(null);
    setQuoteError(null);
  };

  const handleSubmitOrder = async (formData: {
    customer_name: string;
    customer_email: string;
    notes: string;
  }) => {
    if (!filePath || !selectedTechId || !selectedMaterialId || !quote) return;

    setOrderSubmitting(true);
    setOrderError(null);

    try {
      const body = new FormData();
      body.append('customer_name', formData.customer_name);
      body.append('customer_email', formData.customer_email);
      body.append('notes', formData.notes);
      body.append('technology_id', String(selectedTechId));
      body.append('material_id', String(selectedMaterialId));
      body.append('quantity', String(quantity));
      body.append('file_path', filePath);
      body.append('original_filename', originalFilename);
      body.append('volume_cm3', String(parseResult?.volume_cm3 ?? 0));
      body.append('surface_area_cm2', String(parseResult?.surface_area_cm2 ?? 0));
      body.append('bounding_box_json', JSON.stringify(parseResult?.bounding_box ?? {}));
      body.append('quoted_price', String(quote.total_price));

      const res = await fetch('/api/orders', {
        method: 'POST',
        body,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit order');
      }

      const order = await res.json();
      setOrderId(order.id);
      setOrderSuccess(true);
    } catch (err: any) {
      setOrderError(err.message);
    } finally {
      setOrderSubmitting(false);
    }
  };

  // Determine current step for visual indicator
  const getStep = (): Step => {
    if (orderSuccess) return 'success';
    if (parseResult && selectedTechId && selectedMaterialId && quote) return 'quote';
    if (parseResult) return 'configure';
    return 'upload';
  };

  const currentStep = getStep();

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Order Submitted!</h1>
          <p className="text-gray-600 mb-2">
            Your order #{orderId} has been received. We'll review it and get back to you shortly.
          </p>
          <p className="text-sm text-gray-400 mb-8">
            Check your email for confirmation and updates.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => {
                setOrderSuccess(false);
                setOrderId(null);
                setCurrentFile(null);
                setFilePath('');
                setOriginalFilename('');
                setParseResult(null);
                setSelectedTechId(null);
                setSelectedMaterialId(null);
                setQuantity(1);
                setQuote(null);
              }}
              className="btn-primary"
            >
              Get Another Quote
            </button>
            <Link to="/admin" className="btn-secondary">
              Admin Panel
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Printer className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">Print3D Studio</span>
          </div>
          <Link
            to="/admin"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-indigo-600 transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            Admin
          </Link>
        </div>
      </header>

      {/* Hero */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white py-12 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">
            Get an instant quote for your 3D print
          </h1>
          <p className="text-indigo-200 text-lg">
            Upload your model, choose your technology and material, and receive a precise price in seconds.
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Steps */}
          <div className="lg:col-span-2 space-y-8">

            {/* Step 1: Upload */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  parseResult ? 'bg-green-500 text-white' : 'bg-indigo-600 text-white'
                }`}>
                  {parseResult ? '✓' : '1'}
                </div>
                <h2 className="text-base font-semibold text-gray-900">Upload your 3D model</h2>
              </div>
              <FileUpload
                onFileAnalyzed={handleFileAnalyzed}
                onFileRemoved={handleFileRemoved}
                currentFile={currentFile}
                parseResult={parseResult}
              />
            </section>

            {/* Step 2: Technology */}
            <section className={!parseResult ? 'opacity-50 pointer-events-none' : ''}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  selectedTechId ? 'bg-green-500 text-white' : 'bg-gray-300 text-white'
                }`}>
                  {selectedTechId ? '✓' : '2'}
                </div>
                <h2 className="text-base font-semibold text-gray-900">Select Technology</h2>
              </div>

              {loadingTechs ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                </div>
              ) : (
                <TechSelector
                  technologies={technologies}
                  selectedId={selectedTechId}
                  onSelect={handleTechSelect}
                  disabled={!parseResult}
                />
              )}
            </section>

            {/* Step 3: Material */}
            <section className={!selectedTechId ? 'opacity-50 pointer-events-none' : ''}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  selectedMaterialId ? 'bg-green-500 text-white' : 'bg-gray-300 text-white'
                }`}>
                  {selectedMaterialId ? '✓' : '3'}
                </div>
                <h2 className="text-base font-semibold text-gray-900">Select Material</h2>
              </div>
              <MaterialSelector
                materials={availableMaterials}
                selectedId={selectedMaterialId}
                onSelect={setSelectedMaterialId}
                disabled={!selectedTechId}
              />
            </section>

            {/* Step 4: Quantity */}
            <section className={!selectedMaterialId ? 'opacity-50 pointer-events-none' : ''}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  selectedMaterialId ? 'bg-indigo-600 text-white' : 'bg-gray-300 text-white'
                }`}>
                  4
                </div>
                <h2 className="text-base font-semibold text-gray-900">Quantity</h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || !selectedMaterialId}
                    className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-14 text-center font-semibold text-gray-900 text-sm">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(q => Math.min(999, q + 1))}
                    disabled={!selectedMaterialId}
                    className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-sm text-gray-500">units</span>
              </div>
            </section>

            {/* Order Form */}
            {quote && !quoteLoading && (
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold text-white">
                    5
                  </div>
                  <h2 className="text-base font-semibold text-gray-900">Your Details</h2>
                </div>
                <div className="card p-6">
                  <OrderForm
                    onSubmit={handleSubmitOrder}
                    isSubmitting={orderSubmitting}
                    error={orderError}
                    totalPrice={quote.total_price}
                  />
                </div>
              </section>
            )}
          </div>

          {/* Right: Quote Card (sticky) */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              {quoteLoading && (
                <div className="card p-8 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Calculating your quote...</p>
                </div>
              )}

              {quoteError && (
                <div className="card p-5 border-red-200">
                  <p className="text-red-600 text-sm">{quoteError}</p>
                </div>
              )}

              {quote && !quoteLoading && parseResult && selectedTech && selectedMaterial && (
                <QuoteCard
                  quote={quote}
                  parseResult={parseResult}
                  quantity={quantity}
                  technologyName={selectedTech.name}
                  materialName={selectedMaterial.name}
                  leadTimeDays={selectedTech.lead_time_days}
                />
              )}

              {!quote && !quoteLoading && (
                <div className="card p-8 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Printer className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="font-semibold text-gray-700 mb-2">Your quote will appear here</h3>
                  <p className="text-sm text-gray-400">
                    Upload a file, select a technology and material to see pricing.
                  </p>

                  {/* Steps tracker */}
                  <div className="mt-6 space-y-2 text-left">
                    {[
                      { label: 'Upload 3D model', done: !!parseResult },
                      { label: 'Choose technology', done: !!selectedTechId },
                      { label: 'Select material', done: !!selectedMaterialId },
                    ].map((step, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${
                          step.done ? 'bg-green-500' : 'bg-gray-200'
                        }`}>
                          {step.done && (
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className={`text-xs ${step.done ? 'text-green-700 font-medium' : 'text-gray-400'}`}>
                          {step.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
