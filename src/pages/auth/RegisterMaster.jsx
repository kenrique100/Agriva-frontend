// src/pages/auth/RegisterMaster.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "@/utils/formatters";
import {
    Sprout, Mail, LockKeyhole, UserRound, Building2,
    CalendarDays, Phone, Globe2, MapPin, CheckCircle2,
    Eye, EyeOff, ArrowRight, AlertCircle, Coins, Contact
} from "lucide-react";

import agrivaEmblem from "../../assets/agriva_emblem.png";
import farmBackground from "../../assets/vineyard-france.jpg";

const COUNTRIES = [
    { name: 'Cameroon', currency: 'XAF' },
    { name: 'Nigeria', currency: 'NGN' },
    { name: 'Ghana', currency: 'GHS' },
    { name: 'Kenya', currency: 'KES' },
    { name: 'South Africa', currency: 'ZAR' },
    { name: 'United States', currency: 'USD' },
    { name: 'United Kingdom', currency: 'GBP' },
    { name: 'France', currency: 'EUR' },
    { name: 'Canada', currency: 'CAD' },
    { name: 'Australia', currency: 'AUD' },
];

const CURRENCIES = [
    'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY',
    'INR', 'NGN', 'GHS', 'ZAR', 'XAF', 'XOF', 'KES', 'UGX', 'TZS', 'RWF'
];

const benefits = [
    "Track income and expenses effortlessly",
    "Monitor investments and budgets",
    "Generate detailed financial reports",
    "Collaborate with your entire team",
];

const initialForm = {
    email: "", name: "", username: "", password: "", farmName: "",
    nationalId: "", // NEW REQUIRED FIELD
    gender: "", dateOfBirth: "", phoneNumber: "", country: "",
    state: "", city: "", address: "", postalCode: "",
    currency: "XAF", userAgreement: false,
};

const MIN_PASSWORD_LENGTH = 12;

export default function RegisterMaster() {
    const [form, setForm] = useState(initialForm);
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const { adoptSession } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const countryData = COUNTRIES.find(c => c.name === form.country);
        if (countryData) {
            setForm((prev) => ({ ...prev, currency: countryData.currency }));
        }
    }, [form.country]);

    const updateField = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!form.userAgreement) {
            setError("Please accept the Terms of Service and Privacy Policy.");
            return;
        }

        if (!form.password || form.password.length < MIN_PASSWORD_LENGTH) {
            setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
            return;
        }

        if (form.dateOfBirth) {
            const birthDate = new Date(form.dateOfBirth);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const m = today.getMonth() - birthDate.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
            if (age < 18) {
                setError("You must be at least 18 years old to register.");
                return;
            }
        } else {
            setError("Date of birth is required.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post('/users/register/master', form);
            adoptSession(res.data);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
        } finally {
            setSubmitting(false);
        }
    };

    const inputClasses = "w-full h-[43px] px-3.5 bg-[#f8faf8] border border-[#dce6de] rounded-lg text-[12px] text-[#23392a] placeholder-[#898d89] focus:border-[#16a34a] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#16a34a]/10 transition-colors duration-150 flex items-center";
    const labelClasses = "block text-[11px] font-bold text-[#34483a] mb-1.5";
    const iconWrapperClasses = "relative flex items-center";
    const iconClasses = "absolute left-3 w-[17px] h-[17px] text-[#819889] pointer-events-none";

    return (
        <div className="min-h-screen bg-[#f3f6f4] font-sans antialiased text-[#14251b] p-4 sm:p-6 lg:p-8 flex items-center justify-center">
            <div className="w-full max-w-[1180px] min-h-[760px] bg-white border border-[#e2e8e4] rounded-[22px] shadow-[0_24px_65px_rgba(21,48,31,0.12)] overflow-hidden flex flex-col lg:grid lg:grid-cols-[0.88fr_1.12fr] my-auto">

                {/* LEFT BRAND PANEL */}
                <section
                    className="relative hidden lg:flex flex-col justify-between p-10 text-white bg-cover bg-center bg-no-repeat"
                    style={{ backgroundImage: `url(${farmBackground})` }}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#082312]/58 via-[#082312]/70 to-[#05180c]/91 pointer-events-none" />
                    <div className="relative z-10 flex flex-col h-full w-full">
                        <Link to="/" className="inline-flex items-center gap-3 text-white no-underline">
                            <img src={agrivaEmblem} alt="Agriva emblem" className="w-[46px] h-[46px] object-contain" />
                            <span className="text-[30px] font-[850] tracking-[-1.3px] leading-tight">AGRIVA</span>
                        </Link>

                        <div className="mt-[76px] max-w-[450px]">
                            <span className="inline-flex items-center gap-2 mb-5 text-[#b8f7c7] text-[11px] font-extrabold tracking-[1.3px] leading-relaxed">
                                <Sprout size={16} /> SMARTER FARMING STARTS HERE
                            </span>
                            <h1 className="text-[clamp(29px,2.8vw,43px)] font-[850] leading-[1.16] tracking-[-1.5px] mb-5 text-shadow-md">
                                Manage your farm<br />smarter, not harder.
                            </h1>
                            <p className="text-[15px] text-[#f0f7f1] font-[450] leading-[1.85] text-shadow-sm mb-8">
                                Join farmers optimizing their operations, tracking finances, and growing their agricultural businesses with one all-in-one platform.
                            </p>
                            <ul className="flex flex-col gap-[17px] m-0 p-0 list-none">
                                {benefits.map((benefit) => (
                                    <li key={benefit} className="flex items-start gap-3 text-[13px] font-[550] leading-relaxed">
                                        <CheckCircle2 size={19} className="shrink-0 mt-0.5 text-[#69f0a1]" />
                                        <span>{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="mt-auto pt-12 flex flex-col gap-6">
                            <div className="flex items-center gap-3 text-[#e8f8eb] text-[13px] leading-relaxed">
                                <Sprout size={18} className="shrink-0 text-[#8af0a7]" />
                                <span>Grow better.<br /><strong className="text-white font-[750]">Build a thriving farm.</strong></span>
                            </div>
                            <div className="flex items-center gap-3 pt-6 border-t border-white/25">
                                <div className="grid place-items-center w-[42px] h-[42px] rounded-full bg-white/16 border border-white/45 text-white text-[12px] font-extrabold shrink-0">AK</div>
                                <div className="flex flex-col gap-1">
                                    <strong className="text-white text-[13px] font-[750]">Built for modern farmers</strong>
                                    <span className="text-[#e4eee5] text-[11px] leading-relaxed">One farm. One platform. More possibilities.</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* RIGHT FORM PANEL */}
                <section className="w-full p-6 sm:p-[38px_42px] bg-white">
                    <div className="w-full max-w-[510px] mx-auto">
                        <header className="mb-7">
                            <div className="flex lg:hidden items-center gap-2 mb-7">
                                <img src={agrivaEmblem} alt="Agriva" className="w-9 h-9 object-contain" />
                                <span className="text-[#15803d] text-[24px] font-[850] tracking-[-1px]">AGRIVA</span>
                            </div>
                            <span className="block mb-2 text-[#15803d] text-[10px] font-extrabold tracking-[1.2px]">YOUR FARM JOURNEY STARTS HERE</span>
                            <h2 className="text-[clamp(25px,2.1vw,31px)] font-[850] leading-tight tracking-[-0.9px] text-[#14251b] mb-2">Create Your Account</h2>
                            <p className="text-[13px] text-[#65766b] leading-relaxed m-0">Get started with Agriva in less than 2 minutes.</p>
                        </header>

                        {error && (
                            <div className="mb-6 p-3 bg-red-50 text-red-700 text-[12px] rounded-lg border border-red-200 flex items-start gap-2">
                                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <fieldset className="border-0 p-0 m-0 mb-6">
                                <legend className="flex items-center gap-2.5 w-full pb-3 mb-5 border-b border-[#edf1ed] text-[13px] font-[750] text-[#1b3023]">
                                    <UserRound size={17} className="text-[#16a34a]" /> Account Details
                                </legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[17px]">
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="email" className={labelClasses}>Email Address</label>
                                        <div className={iconWrapperClasses}>
                                            <Mail size={17} className={iconClasses} />
                                            <input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={updateField} autoComplete="email" required className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="name" className={labelClasses}>Full Name <span className="text-[#839087] font-[450]">(Optional)</span></label>
                                        <div className={iconWrapperClasses}>
                                            <UserRound size={17} className={iconClasses} />
                                            <input id="name" name="name" type="text" placeholder="John Doe"
                                                   value={form.name} onChange={updateField} autoComplete="name"
                                                   className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="username" className={labelClasses}>Username <span className="text-[#839087] font-[450]">(Optional)</span></label>
                                        <div className={iconWrapperClasses}>
                                            <UserRound size={17} className={iconClasses} />
                                            <input id="username" name="username" type="text" placeholder="Choose a username" value={form.username} onChange={updateField} autoComplete="username" className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="password" className={labelClasses}>Password</label>
                                        <div className={iconWrapperClasses}>
                                            <LockKeyhole size={17} className={iconClasses} />
                                            <input
                                                id="password" name="password"
                                                type={showPassword ? "text" : "password"}
                                                placeholder={`Create a password (min ${MIN_PASSWORD_LENGTH} chars)`}
                                                value={form.password} onChange={updateField}
                                                autoComplete="new-password"
                                                minLength={MIN_PASSWORD_LENGTH}
                                                required
                                                className={`${inputClasses} pl-[37px] pr-[43px]`}
                                            />
                                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 grid place-items-center w-8 h-8 rounded-md text-[#718477] hover:bg-[#eaf4ec] hover:text-[#15803d] transition-colors" aria-label={showPassword ? "Hide password" : "Show password"}>
                                                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                            </button>
                                        </div>
                                        <span className="text-[10px] text-[#77877b]">Use at least {MIN_PASSWORD_LENGTH} characters.</span>
                                    </div>
                                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                                        <label htmlFor="farmName" className={labelClasses}>Farm Name</label>
                                        <div className={iconWrapperClasses}>
                                            <Building2 size={17} className={iconClasses} />
                                            <input id="farmName" name="farmName" type="text" placeholder="Green Valley Farm" value={form.farmName} onChange={updateField} autoComplete="organization" required className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                </div>
                            </fieldset>

                            <fieldset className="border-0 p-0 m-0 mb-6">
                                <legend className="flex items-center gap-2.5 w-full pb-3 mb-5 border-b border-[#edf1ed] text-[13px] font-[750] text-[#1b3023]">
                                    <UserRound size={17} className="text-[#16a34a]" /> Personal Information
                                </legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[17px]">

                                    {/* NEW NATIONAL ID FIELD */}
                                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                                        <label htmlFor="nationalId" className={labelClasses}>National ID Number</label>
                                        <div className={iconWrapperClasses}>
                                            <Contact size={17} className={iconClasses} />
                                            <input
                                                id="nationalId"
                                                name="nationalId"
                                                type="text"
                                                placeholder="e.g. CM123456789"
                                                value={form.nationalId}
                                                onChange={updateField}
                                                required
                                                maxLength={15}
                                                pattern="^[A-Za-z0-9-]*$"
                                                title="Only letters, numbers, and hyphens are allowed"
                                                className={`${inputClasses} pl-[37px]`}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="gender" className={labelClasses}>Gender</label>
                                        <div className={iconWrapperClasses}>
                                            <UserRound size={17} className={iconClasses} />
                                            <select id="gender" name="gender" value={form.gender} onChange={updateField} required className={`${inputClasses} pl-[37px]`}>
                                                <option value="">Select gender</option>
                                                <option value="MALE">Male</option>
                                                <option value="FEMALE">Female</option>
                                                <option value="OTHER">Other</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="dateOfBirth" className={labelClasses}>Date of Birth</label>
                                        <div className={iconWrapperClasses}>
                                            <CalendarDays size={17} className={iconClasses} />
                                            <input id="dateOfBirth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={updateField} autoComplete="bday" required className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                                        <label htmlFor="phoneNumber" className={labelClasses}>Phone Number</label>
                                        <div className={iconWrapperClasses}>
                                            <Phone size={17} className={iconClasses} />
                                            <input id="phoneNumber" name="phoneNumber" type="tel" placeholder="+237 6XX XXX XXX" value={form.phoneNumber} onChange={updateField} autoComplete="tel" required className={`${inputClasses} pl-[37px]`} />
                                        </div>
                                    </div>
                                </div>
                            </fieldset>

                            <fieldset className="border-0 p-0 m-0 mb-6">
                                <legend className="flex items-center gap-2.5 w-full pb-3 mb-5 border-b border-[#edf1ed] text-[13px] font-[750] text-[#1b3023]">
                                    <MapPin size={17} className="text-[#16a34a]" /> Location &amp; Preferences
                                </legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[17px]">
                                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                                        <label htmlFor="country" className={labelClasses}>Country</label>
                                        <div className={iconWrapperClasses}>
                                            <Globe2 size={17} className={iconClasses} />
                                            <select id="country" name="country" value={form.country} onChange={updateField} required className={`${inputClasses} pl-[37px]`}>
                                                <option value="">Select country</option>
                                                {COUNTRIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="state" className={labelClasses}>State / Province</label>
                                        <input id="state" name="state" type="text" placeholder="e.g. Centre" value={form.state} onChange={updateField} autoComplete="address-level1" required className={inputClasses} />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="city" className={labelClasses}>City</label>
                                        <input id="city" name="city" type="text" placeholder="e.g. Yaoundé" value={form.city} onChange={updateField} autoComplete="address-level2" required className={inputClasses} />
                                    </div>
                                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                                        <label htmlFor="address" className={labelClasses}>Street Address</label>
                                        <input id="address" name="address" type="text" placeholder="Street, building, or neighborhood" value={form.address} onChange={updateField} autoComplete="street-address" required className={inputClasses} />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="postalCode" className={labelClasses}>Postal Code</label>
                                        <input id="postalCode" name="postalCode" type="text" placeholder="Postal code" value={form.postalCode} onChange={updateField} autoComplete="postal-code" className={inputClasses} />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="currency" className={labelClasses}>Preferred Currency</label>
                                        <div className={iconWrapperClasses}>
                                            <Coins size={17} className={iconClasses} />
                                            <select id="currency" name="currency" value={form.currency} onChange={updateField} required className={`${inputClasses} pl-[37px]`}>
                                                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </fieldset>

                            <label className="flex items-start gap-3 p-4 mb-6 bg-[#f8faf8] border border-[#e0e9e1] rounded-[10px] text-[11px] text-[#56665b] leading-[1.85] cursor-pointer hover:bg-[#f4f7f5] transition-colors">
                                <input type="checkbox" name="userAgreement" checked={form.userAgreement} onChange={updateField} required className="w-4 h-4 mt-0.5 accent-[#16a34a] cursor-pointer shrink-0" />
                                <span>
                                    I agree to the <Link to="/terms" target="_blank" rel="noreferrer" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">Terms of Service</Link> and <Link to="/privacy" target="_blank" rel="noreferrer" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">Privacy Policy</Link>. I confirm that I am at least 18 years old and have the authority to create this farm account.
                                </span>
                            </label>

                            <button type="submit" disabled={submitting} className="flex items-center justify-center gap-2.5 w-full min-h-[47px] px-4 py-3 bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-70 disabled:cursor-wait text-white text-[13px] font-[750] rounded-lg shadow-[0_5px_12px_rgba(22,163,74,0.19)] hover:shadow-[0_8px_18px_rgba(22,163,74,0.24)] hover:-translate-y-[1px] transition-all duration-150 focus:outline-none focus:ring-4 focus:ring-[#16a34a]/30">
                                {submitting ? (
                                    <span className="flex items-center gap-2">
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                        Creating Account...
                                    </span>
                                ) : (
                                    <>Create Account <ArrowRight size={18} /></>
                                )}
                            </button>
                        </form>

                        <footer className="mt-6 text-center text-[12px] text-[#6c7b70]">
                            Already have an account?{" "}
                            <Link to="/login" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline ml-1">Sign in</Link>
                        </footer>
                    </div>
                </section>
            </div>
        </div>
    );
}