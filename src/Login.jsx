import { useState } from 'react'
import * as Lucide from 'lucide-react'
import Button from './components/Button'
import { supabase } from './lib/supabase'

const Login = () => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [rememberMe, setRememberMe] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        setLoading(true)

        try {
            const { data, error: signInError } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (signInError) throw signInError

            // Successfully logged in
            console.log('Login successful:', data)
            
            // Store session if "Remember me" is checked
            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true')
            }
            
            // Store session if "Remember me" is checked
            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true')
            }

            // TODO: Redirect to dashboard or home page
            // For now, just log the user data
            alert('Login successful! Welcome back.')
            
        } catch (error) {
            console.error('Login error:', error)
            if (error.message === 'Invalid login credentials') {
                setError('Invalid email or password')
            } else if (error.message.includes('Email not confirmed')) {
                setError('Please verify your email before logging in')
            } else {
                setError(error.message || 'An error occurred during login')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center p-4 bg-white">
            <div className="w-full max-w-sm">
                {/* Login Box */}
                <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-6">
                    {/* Logo/Header */}
                    <div className="text-center mb-6">
                        <div className="flex items-center justify-center gap-2 mb-1">
                            <Lucide.Car className="w-6 h-6 text-green-600" />
                            <h1 className="text-2xl font-bold text-gray-900">AutoMate</h1>
                        </div>
                        <p className="text-xs text-gray-600">Sign in to your account</p>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                            <p className="text-xs text-red-800 text-center">{error}</p>
                        </div>
                    )}

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Email Input */}
                        <div>
                            <label htmlFor="email" className="block text-xs font-medium text-gray-700 mb-1">
                                Email Address
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                    <Lucide.Mail className="h-4 w-4 text-gray-400" />
                                </div>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value)
                                        setError(null)
                                    }}
                                    className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                                    placeholder="you@example.com"
                                    required
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <label htmlFor="password" className="block text-xs font-medium text-gray-700 mb-1">
                                Password
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                    <Lucide.Lock className="h-4 w-4 text-gray-400" />
                                </div>
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value)
                                        setError(null)
                                    }}
                                    className="block w-full pl-9 pr-9 py-2 text-sm border border-gray-300 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                                    placeholder="••••••••"
                                    required
                                    disabled={loading}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center"
                                    disabled={loading}
                                >
                                    {showPassword ? (
                                        <Lucide.EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                                    ) : (
                                        <Lucide.Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center">
                                <input
                                    id="remember-me"
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="h-3 w-3 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                                    disabled={loading}
                                />
                                <label htmlFor="remember-me" className="ml-1.5 block text-gray-700">
                                    Remember me
                                </label>
                            </div>
                            <a href="#" className="font-medium text-green-600 hover:text-green-500">
                                Forgot password?
                            </a>
                        </div>

                        {/* Submit Button */}
                        <Button 
                            type="submit" 
                            fullWidth 
                            size="sm" 
                            variant="primary" 
                            className="mt-4 bg-green-600 hover:bg-green-700 text-white"
                            disabled={loading}
                            loading={loading}
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                        </Button>
                    </form>

                    {/* Divider */}
                    <div className="mt-5">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300"></div>
                            </div>
                            <div className="relative flex justify-center text-xs">
                                <span className="px-2 bg-white text-gray-500">Or continue with</span>
                            </div>
                        </div>
                    </div>

                    {/* Sign Up Link */}
                    <p className="mt-5 text-center text-xs text-gray-600">
                        Don't have an account?{' '}
                        <button
                            type="button"
                            onClick={() => window.navigateTo('/signup')}
                            className="font-medium text-green-600 hover:text-green-500 bg-transparent border-none cursor-pointer"
                            disabled={loading}
                        >
                            Sign up for free
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default Login