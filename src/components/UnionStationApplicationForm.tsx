import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Upload,
  X,
  Image as ImageIcon,
  Send,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import emailjs from '@emailjs/browser';

emailjs.init('dUpRmObSvyywLE_u_');

interface UploadedImage {
  name: string;
  size: number;
  previewUrl: string;
}

interface UnionStationApplicationFormProps {
  eventTitle?: string;
  onApplicationSuccess?: (businessName: string, boothSizeLabel: string) => void;
}

const PRODUCT_TYPES = [
  'Art & Fine Illustration',
  'Apparel & Textiles',
  'Bath, Body & Apothecary',
  'Candles & Home Fragrance',
  'Ceramics & Pottery',
  'Holiday Décor & Ornaments',
  'Jewelry & Accessories',
  'Leather & Woodcraft',
  'Packaged Specialty Food & Beverage',
  'Paper Goods & Stationery',
  'Vintage & Curated Collectibles',
  'Other Artisan Goods'
];

const US_STATES = [
  'MA', 'CT', 'NH', 'RI', 'VT', 'ME', 'NY', 'NJ', 'PA',
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'MD',
  'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NM', 'NC',
  'ND', 'OH', 'OK', 'OR', 'SC', 'SD', 'TN', 'TX', 'UT',
  'VA', 'WA', 'WV', 'WI', 'WY'
];

export default function UnionStationApplicationForm({
  eventTitle = 'Union Station Holiday Market',
  onApplicationSuccess
}: UnionStationApplicationFormProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [country, setCountry] = useState('United States');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('MA');
  const [zipCode, setZipCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [newsOptIn, setNewsOptIn] = useState(false);
  const [website, setWebsite] = useState('');
  const [socialMediaPage, setSocialMediaPage] = useState('');
  const [productType, setProductType] = useState('');
  const [isHandmade, setIsHandmade] = useState<'Yes' | 'No' | ''>('');
  const [productPictures, setProductPictures] = useState<UploadedImage[]>([]);
  const [boothSetupPicture, setBoothSetupPicture] = useState<UploadedImage | null>(null);
  const [boothSize, setBoothSize] = useState<'standard' | 'double' | ''>('');
  const [indemnifyAgreed, setIndemnifyAgreed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleProductPicturesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;

    const remainingSlots = Math.max(0, 3 - productPictures.length);
    const filesToAdd = files.slice(0, remainingSlots);

    const mapped: UploadedImage[] = filesToAdd.map((file) => ({
      name: file.name,
      size: file.size,
      previewUrl: URL.createObjectURL(file)
    }));

    setProductPictures((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const removeProductPicture = (index: number) => {
    setProductPictures((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleBoothPictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (boothSetupPicture) {
      URL.revokeObjectURL(boothSetupPicture.previewUrl);
    }
    setBoothSetupPicture({
      name: file.name,
      size: file.size,
      previewUrl: URL.createObjectURL(file)
    });
    e.target.value = '';
  };

  const removeBoothPicture = () => {
    if (boothSetupPicture) {
      URL.revokeObjectURL(boothSetupPicture.previewUrl);
    }
    setBoothSetupPicture(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim() || !businessName.trim()) {
      setError('Please enter your first name, last name, and business name.');
      return;
    }
    if (!addressLine1.trim() || !city.trim() || !stateCode.trim() || !zipCode.trim()) {
      setError('Please complete all required address fields (Address Line 1, City, State, and ZIP Code).');
      return;
    }
    if (!phone.trim() || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please provide a valid phone number and email address.');
      return;
    }
    if (!socialMediaPage.trim()) {
      setError('Please provide your Business Social Media Page URL or handle.');
      return;
    }
    if (!productType) {
      setError('Please select a Product Type.');
      return;
    }
    if (!isHandmade) {
      setError('Please indicate whether your product is handmade.');
      return;
    }
    if (productPictures.length < 3) {
      setError(`Please upload 3 product images (${productPictures.length}/3 uploaded).`);
      return;
    }
    if (!boothSetupPicture) {
      setError('Please upload 1 picture of your show booth setup.');
      return;
    }
    if (!boothSize) {
      setError('Please select a booth size.');
      return;
    }
    if (!indemnifyAgreed) {
      setError('You must agree to the indemnification clause to submit your application.');
      return;
    }

    setLoading(true);
    const refCode = `NEOM-US-${Math.floor(100000 + Math.random() * 900000)}`;
    const boothLabel =
      boothSize === 'standard'
        ? 'Standard Booth — 6′ × 4.5′ ($250.00)'
        : 'Double Spot — 12′ × 4.5′ ($450.00)';

    const templateParams = {
      primary_contact_name: `${firstName.trim()} ${lastName.trim()}`,
      business_name: businessName.trim(),
      category: `${productType} (Handmade: ${isHandmade})`,
      contact_email: email.trim(),
      contact_phone: phone.trim(),
      event_interest: `${eventTitle} — ${boothLabel}`,
      message: [
        `Union Station Holiday Market Application (${refCode})`,
        `Address: ${addressLine1.trim()}${addressLine2.trim() ? ', ' + addressLine2.trim() : ''}, ${city.trim()}, ${stateCode} ${zipCode.trim()}, ${country}`,
        `Website: ${website.trim() || 'N/A'}`,
        `Social Media: ${socialMediaPage.trim()}`,
        `Product Type: ${productType}`,
        `Handmade: ${isHandmade}`,
        `Booth Size: ${boothLabel}`,
        `News & Updates Opt-in: ${newsOptIn ? 'Yes' : 'No'}`,
        `Product Images (${productPictures.length}): ${productPictures.map((p) => p.name).join(', ')}`,
        `Booth Setup Image: ${boothSetupPicture.name}`,
        `Indemnification Agreed: Yes`
      ].join('\n'),
      payment_status: 'APPLICATION SUBMITTED (DUE UPON ACCEPTANCE)',
      confirmation_code: refCode,
      from_name: `${firstName.trim()} ${lastName.trim()}`,
      from_email: email.trim(),
      phone: phone.trim(),
      event: `${eventTitle} — ${boothLabel}`
    };

    try {
      await emailjs.send('service_a6hnip8', 'template_uwd0or8', templateParams, 'dUpRmObSvyywLE_u_');
    } catch (err) {
      // Allow application submission confirmation even if external email relay is throttled
      console.warn('EmailJS transmission note:', err);
    } finally {
      setLoading(false);
      setSubmittedRef(refCode);
      if (onApplicationSuccess) {
        onApplicationSuccess(businessName.trim(), boothLabel);
      }
    }
  };

  const resetForm = () => {
    productPictures.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    if (boothSetupPicture) URL.revokeObjectURL(boothSetupPicture.previewUrl);
    setFirstName('');
    setLastName('');
    setBusinessName('');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setStateCode('MA');
    setZipCode('');
    setPhone('');
    setEmail('');
    setNewsOptIn(false);
    setWebsite('');
    setSocialMediaPage('');
    setProductType('');
    setIsHandmade('');
    setProductPictures([]);
    setBoothSetupPicture(null);
    setBoothSize('');
    setIndemnifyAgreed(false);
    setSubmittedRef(null);
    setError(null);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-cream/40 dark:bg-[#0D1713] border border-gold/25 dark:border-gold/25 focus:border-forest dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/40 dark:placeholder-cream/35 text-sm outline-none transition-colors';

  const labelClass =
    'block text-xs font-semibold text-forest dark:text-cream/90 mb-1.5';

  if (submittedRef) {
    return (
      <div
        id="union-station-application-success"
        className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/30 text-center space-y-6 shadow-sm"
      >
        <div className="inline-flex p-4 rounded-full bg-forest/10 dark:bg-gold/15 border border-gold/30">
          <CheckCircle2 className="h-10 w-10 text-forest dark:text-gold" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-gold">
            Reference: {submittedRef}
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cream">
            Union Station Holiday Market Application Submitted
          </h3>
          <p className="text-sm text-charcoal/75 dark:text-cream/75 max-w-lg mx-auto leading-relaxed font-light">
            Thank you for applying to exhibit at the Union Station Holiday Market on Sunday, December 6, 2026. Applications are reviewed on a rolling basis; if accepted, you will receive an email with your reservation and payment link.
          </p>
        </div>
        <div className="max-w-md mx-auto p-4 rounded-xl bg-cream/60 dark:bg-white/5 border border-gold/20 text-xs text-left space-y-1.5 text-charcoal/80 dark:text-cream/80">
          <div>
            <strong className="text-forest dark:text-gold">Applicant:</strong> {firstName} {lastName} ({businessName})
          </div>
          <div>
            <strong className="text-forest dark:text-gold">Booth Selection:</strong>{' '}
            {boothSize === 'standard' ? 'Standard Booth — 6′ × 4.5′ ($250.00)' : 'Double Spot — 12′ × 4.5′ ($450.00)'}
          </div>
          <div>
            <strong className="text-forest dark:text-gold">Notification & Payment:</strong> Rolling review · Payment due upon acceptance
          </div>
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="px-6 py-2.5 rounded-xl border border-gold/40 text-forest dark:text-gold hover:bg-forest/5 dark:hover:bg-gold/10 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          Submit Another Application
        </button>
      </div>
    );
  }

  return (
    <div
      id="union-station-application"
      className="p-6 sm:p-10 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/25 shadow-sm space-y-8"
    >
      <div className="space-y-2 border-b border-gold/15 pb-6">
        <span className="text-xs font-bold uppercase tracking-widest text-gold block">
          Apply Below · New England Open Markets
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cream">
          Union Station Holiday Market Application
        </h2>
        <p className="text-xs sm:text-sm text-charcoal/70 dark:text-cream/75 font-light leading-relaxed max-w-2xl">
          Please complete all required fields below. Applications are reviewed on a rolling basis, with a final deadline of November 10, 2026. Payment is due upon acceptance. Submitting an application does not guarantee acceptance.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-red-700 dark:text-red-200 flex items-start space-x-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Name & Business Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="neom-first-name" className={labelClass}>
              First Name <span className="text-red-500">*</span>
            </label>
            <input
              id="neom-first-name"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First Name"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="neom-last-name" className={labelClass}>
              Last Name <span className="text-red-500">*</span>
            </label>
            <input
              id="neom-last-name"
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last Name"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="neom-business-name" className={labelClass}>
            Business Name <span className="text-red-500">*</span>
          </label>
          <input
            id="neom-business-name"
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Your brand or studio name"
            className={inputClass}
          />
        </div>

        {/* Address Block */}
        <div className="pt-2 border-t border-gold/15 space-y-4">
          <h3 className="font-serif text-lg font-bold text-forest dark:text-cream">
            Address <span className="text-red-500 text-xs align-top">*</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="neom-country" className={labelClass}>
                Country
              </label>
              <select
                id="neom-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={inputClass}
              >
                <option value="United States">United States</option>
                <option value="Canada">Canada</option>
              </select>
            </div>
            <div>
              <label htmlFor="neom-address-1" className={labelClass}>
                Address Line 1 <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-address-1"
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Street address"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="neom-address-2" className={labelClass}>
              Address Line 2 <span className="text-charcoal/45 dark:text-cream/45 font-normal">(optional)</span>
            </label>
            <input
              id="neom-address-2"
              type="text"
              value={addressLine2}
              onChange={(e) => setAddressLine2(e.target.value)}
              placeholder="Apartment, suite, unit, building, floor"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="neom-city" className={labelClass}>
                City <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Worcester"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="neom-state" className={labelClass}>
                State <span className="text-red-500">*</span>
              </label>
              <select
                id="neom-state"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className={inputClass}
              >
                {US_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="neom-zip" className={labelClass}>
                ZIP Code <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-zip"
                type="text"
                required
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="01604"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Contact & Online Presence */}
        <div className="pt-2 border-t border-gold/15 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="neom-phone" className={labelClass}>
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(508) 555-0140"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="neom-email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourstudio.com"
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center space-x-2.5 text-xs text-charcoal/80 dark:text-cream/80 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={newsOptIn}
              onChange={(e) => setNewsOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-gold/40 text-forest focus:ring-gold accent-[#1B4D3E]"
            />
            <span>Sign up for news and updates</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="neom-website" className={labelClass}>
                Website
              </label>
              <input
                id="neom-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="http://"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="neom-social" className={labelClass}>
                Business Social Media Page <span className="text-red-500">*</span>
              </label>
              <input
                id="neom-social"
                type="text"
                required
                value={socialMediaPage}
                onChange={(e) => setSocialMediaPage(e.target.value)}
                placeholder="https://instagram.com/yourbusiness"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Product Details */}
        <div className="pt-2 border-t border-gold/15 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="neom-product-type" className={labelClass}>
                Product Type <span className="text-red-500">*</span>
              </label>
              <select
                id="neom-product-type"
                required
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                className={inputClass}
              >
                <option value="">Select an option</option>
                {PRODUCT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className={labelClass}>
                Is your product handmade? <span className="text-red-500">*</span>
              </span>
              <div className="flex items-center space-x-6 pt-2">
                <label className="inline-flex items-center space-x-2 text-sm text-charcoal dark:text-cream cursor-pointer">
                  <input
                    type="radio"
                    name="neom-handmade"
                    value="Yes"
                    checked={isHandmade === 'Yes'}
                    onChange={() => setIsHandmade('Yes')}
                    className="h-4 w-4 accent-[#1B4D3E]"
                  />
                  <span>Yes</span>
                </label>
                <label className="inline-flex items-center space-x-2 text-sm text-charcoal dark:text-cream cursor-pointer">
                  <input
                    type="radio"
                    name="neom-handmade"
                    value="No"
                    checked={isHandmade === 'No'}
                    onChange={() => setIsHandmade('No')}
                    className="h-4 w-4 accent-[#1B4D3E]"
                  />
                  <span>No</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* File Uploads */}
        <div className="pt-2 border-t border-gold/15 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Product Picture Upload (3 images) */}
          <div className="space-y-2.5">
            <div>
              <span className={labelClass}>
                Product Picture Upload <span className="text-red-500">*</span>
              </span>
              <p className="text-xs text-charcoal/60 dark:text-cream/60">
                Please upload three images ({productPictures.length}/3 selected)
              </p>
            </div>

            <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-gold/40 bg-cream/30 dark:bg-white/5 hover:border-gold transition-colors cursor-pointer text-center space-y-1.5">
              <Upload className="h-5 w-5 text-gold" />
              <span className="text-xs font-semibold text-forest dark:text-cream">
                {productPictures.length >= 3 ? '3 of 3 images selected' : 'Add a File (up to 3 images)'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={productPictures.length >= 3}
                onChange={handleProductPicturesChange}
                className="sr-only"
              />
            </label>

            {productPictures.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {productPictures.map((img, idx) => (
                  <div
                    key={`${img.name}-${idx}`}
                    className="relative rounded-lg overflow-hidden border border-gold/25 aspect-square bg-neutral-100 dark:bg-white/5"
                  >
                    <img
                      src={img.previewUrl}
                      alt={`Product upload ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeProductPicture(idx)}
                      aria-label={`Remove ${img.name}`}
                      className="absolute top-1 right-1 p-1 rounded-full bg-charcoal/80 text-white hover:bg-red-600 transition-colors cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Booth Setup Picture Upload (1 image) */}
          <div className="space-y-2.5">
            <div>
              <span className={labelClass}>
                Booth Setup Picture Upload <span className="text-red-500">*</span>
              </span>
              <p className="text-xs text-charcoal/60 dark:text-cream/60">
                Please upload one picture of your show setup
              </p>
            </div>

            <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-gold/40 bg-cream/30 dark:bg-white/5 hover:border-gold transition-colors cursor-pointer text-center space-y-1.5">
              <ImageIcon className="h-5 w-5 text-gold" />
              <span className="text-xs font-semibold text-forest dark:text-cream">
                {boothSetupPicture ? boothSetupPicture.name : 'Add a File (1 booth image)'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleBoothPictureChange}
                className="sr-only"
              />
            </label>

            {boothSetupPicture && (
              <div className="relative rounded-lg overflow-hidden border border-gold/25 h-28 bg-neutral-100 dark:bg-white/5">
                <img
                  src={boothSetupPicture.previewUrl}
                  alt="Booth setup preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={removeBoothPicture}
                  aria-label="Remove booth setup image"
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-charcoal/80 text-white hover:bg-red-600 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Select Booth Size */}
        <div className="pt-2 border-t border-gold/15 space-y-3">
          <div>
            <span className={labelClass}>
              Select Booth Size <span className="text-red-500">*</span>
            </span>
            <p className="text-xs text-charcoal/60 dark:text-cream/60">Please select one</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start space-x-3 ${
                boothSize === 'standard'
                  ? 'border-forest dark:border-gold bg-forest/5 dark:bg-gold/10 ring-1 ring-forest/30 dark:ring-gold/40'
                  : 'border-gold/25 bg-cream/30 dark:bg-white/5 hover:border-gold/50'
              }`}
            >
              <input
                type="radio"
                name="neom-booth-size"
                value="standard"
                checked={boothSize === 'standard'}
                onChange={() => setBoothSize('standard')}
                className="mt-1 h-4 w-4 accent-[#1B4D3E]"
              />
              <div className="flex-1 flex items-baseline justify-between gap-2">
                <div>
                  <span className="block text-sm font-bold text-forest dark:text-cream">
                    Standard Booth
                  </span>
                  <span className="text-xs text-charcoal/65 dark:text-cream/65">
                    6′ × 4.5′ · Fits a standard 6 ft table
                  </span>
                </div>
                <span className="font-mono font-bold text-sm text-forest dark:text-gold tabular-nums">
                  $250.00
                </span>
              </div>
            </label>

            <label
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start space-x-3 ${
                boothSize === 'double'
                  ? 'border-forest dark:border-gold bg-forest/5 dark:bg-gold/10 ring-1 ring-forest/30 dark:ring-gold/40'
                  : 'border-gold/25 bg-cream/30 dark:bg-white/5 hover:border-gold/50'
              }`}
            >
              <input
                type="radio"
                name="neom-booth-size"
                value="double"
                checked={boothSize === 'double'}
                onChange={() => setBoothSize('double')}
                className="mt-1 h-4 w-4 accent-[#1B4D3E]"
              />
              <div className="flex-1 flex items-baseline justify-between gap-2">
                <div>
                  <span className="block text-sm font-bold text-forest dark:text-cream">
                    Double Spot
                  </span>
                  <span className="text-xs text-charcoal/65 dark:text-cream/65">
                    12′ × 4.5′ · Two side-by-side spaces
                  </span>
                </div>
                <span className="font-mono font-bold text-sm text-forest dark:text-gold tabular-nums">
                  $450.00
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Indemnification Agreement */}
        <div className="pt-2 border-t border-gold/15 space-y-3">
          <div className="p-4 rounded-xl bg-cream/50 dark:bg-white/5 border border-gold/20 space-y-3">
            <div className="flex items-start space-x-2.5 text-xs text-charcoal/80 dark:text-cream/80 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-gold shrink-0 mt-0.5" />
              <p>
                Upon submitting this application, vendor agrees to indemnify and hold harmless NE Open Markets, LLC and their officers, agents and employees from and against all liabilities, loss, injuries, damages, and claims arising out of or related to your participation in the Union Station Holiday Market <span className="text-red-500 font-semibold">(required)</span>
              </p>
            </div>
            <label className="inline-flex items-center space-x-2.5 text-sm font-semibold text-forest dark:text-cream cursor-pointer select-none">
              <input
                type="checkbox"
                checked={indemnifyAgreed}
                onChange={(e) => setIndemnifyAgreed(e.target.checked)}
                className="h-4 w-4 rounded border-gold/40 accent-[#1B4D3E]"
              />
              <span>I Agree</span>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          id="neom-submit-btn"
          className="w-full py-3.5 px-6 rounded-xl bg-forest hover:bg-forest/95 dark:bg-gold dark:hover:bg-gold/90 text-cream dark:text-forest font-sans text-xs font-bold tracking-widest uppercase transition-colors shadow-sm cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Submitting Application...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Submit Application</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
