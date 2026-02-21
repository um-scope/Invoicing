import Link from 'next/link';
import { FileText, ArrowRight, CheckCircle, Star, Zap, Shield, BarChart2, Globe } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Nav */}
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">SmartInvoice</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="text-sm text-blue-200 hover:text-white transition-colors px-4 py-2">
            Sign In
          </Link>
          <Link href="/auth/register" className="text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg transition-all">
            Get Started Free
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="container mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 mb-8">
          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
          <span className="text-sm text-blue-200">Nigeria's #1 Business Invoicing Platform</span>
        </div>

        <h1 className="text-5xl lg:text-7xl font-black text-white leading-tight mb-6 max-w-4xl mx-auto">
          Get Paid{' '}
          <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Faster
          </span>
          {' '}with SmartInvoice
        </h1>

        <p className="text-xl text-blue-200 max-w-2xl mx-auto mb-10 leading-relaxed">
          Create professional invoices in minutes, accept payments via Paystack & Flutterwave,
          automate reminders via WhatsApp & Email, and track your business finances — all in one place.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            href="/auth/register"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-4 rounded-xl text-lg transition-all shadow-xl shadow-blue-900/40 hover:shadow-blue-600/40"
          >
            Start for Free
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/invoice/demo"
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-8 py-4 rounded-xl text-lg transition-all border border-white/20"
          >
            View Sample Invoice
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-xl mx-auto">
          {[
            { value: '10,000+', label: 'Active Businesses' },
            { value: '₦2B+', label: 'Payments Processed' },
            { value: '99.9%', label: 'Uptime' },
          ].map(({ value, label }) => (
            <div key={label}>
              <p className="text-2xl lg:text-3xl font-black text-white">{value}</p>
              <p className="text-sm text-blue-300">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Everything you need to run your business</h2>
        <p className="text-blue-300 text-center mb-12 max-w-xl mx-auto">Built specifically for Nigerian freelancers, agencies, and SMEs</p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: FileText, title: 'Professional Invoices', desc: 'Auto-numbered invoices with your branding, VAT calculation, discounts, and PDF export.' },
            { icon: Zap, title: 'Paystack & Flutterwave', desc: 'Generate payment links instantly. Accept cards, bank transfers, USSD, and mobile money.' },
            { icon: Globe, title: 'Smart Reminders', desc: 'Automated reminders via Email, WhatsApp, and SMS. Never chase payments manually again.' },
            { icon: BarChart2, title: 'Financial Reports', desc: 'Revenue trends, expense tracking, profit calculations, and top client insights.' },
            { icon: Shield, title: 'Installment Payments', desc: 'Set up structured payment plans for clients. Track partial payments automatically.' },
            { icon: CheckCircle, title: 'Late Fee Automation', desc: 'Define rules to auto-apply late fees after overdue periods. Clients are notified automatically.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-6 transition-all">
              <div className="w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
              <p className="text-blue-300 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Simple, Transparent Pricing</h2>
        <p className="text-blue-300 text-center mb-12">Start free, upgrade when you're ready</p>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {[
            { name: 'Free', price: '₦0', period: 'forever', features: ['5 invoices/month', 'Basic invoicing', 'Email reminders', 'PDF export'], cta: 'Get Started Free' },
            { name: 'Pro', price: '₦5,000', period: '/month', popular: true, features: ['Unlimited invoices', 'Payment links', 'Installments', 'Late fees', 'WhatsApp & SMS', 'Recurring invoices', 'Expense tracking'], cta: 'Start Pro Trial' },
            { name: 'Business', price: '₦15,000', period: '/month', features: ['Everything in Pro', 'Team accounts', 'Advanced reports', 'Priority support', 'Custom branding'], cta: 'Get Business' },
          ].map(plan => (
            <div key={plan.name} className={`rounded-2xl p-6 ${plan.popular ? 'bg-blue-600 border-2 border-blue-400 relative' : 'bg-white/5 border border-white/10'}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">MOST POPULAR</div>}
              <h3 className={`text-xl font-bold mb-1 ${plan.popular ? 'text-white' : 'text-white'}`}>{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className={`text-3xl font-black ${plan.popular ? 'text-white' : 'text-white'}`}>{plan.price}</span>
                <span className={plan.popular ? 'text-blue-200' : 'text-blue-300'}>{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <CheckCircle className={`w-4 h-4 flex-shrink-0 ${plan.popular ? 'text-blue-200' : 'text-green-400'}`} />
                    <span className={plan.popular ? 'text-blue-100' : 'text-blue-300'}>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/auth/register" className={`block text-center font-bold py-3 rounded-xl transition-all ${plan.popular ? 'bg-white text-blue-600 hover:bg-blue-50' : 'bg-blue-600 text-white hover:bg-blue-500'}`}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 py-10">
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white">SmartInvoice</span>
          </div>
          <p className="text-blue-300 text-sm">© {new Date().getFullYear()} SmartInvoice. Empowering Nigerian businesses.</p>
          <div className="flex justify-center gap-6 mt-4">
            {['Privacy Policy', 'Terms of Service', 'Support'].map(l => (
              <a key={l} href="#" className="text-xs text-blue-400 hover:text-white transition-colors">{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
