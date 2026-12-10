/* Shared Tailwind theme for every page (used by the Tailwind Play CDN). */
tailwind.config = {
    theme: {
        extend: {
            colors: {
                'fluoro-orange': '#FF6B00',
                'fluoro-orange-dark': '#E65100',
                'construction-black': '#0A0A0A',
                'construction-silver': '#C0C0C0',
                'construction-gray': '#2A2A2A',
                'safety-yellow': '#FFD700'
            },
            fontFamily: {
                display: ['"Chakra Petch"', 'sans-serif'],
                body: ['Inter', 'sans-serif']
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'slide-up': 'slideUp 0.8s ease-out forwards',
                'diagonal-stripes': 'diagonalStripes 20s linear infinite'
            },
            keyframes: {
                slideUp: {
                    '0%': { transform: 'translateY(30px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' }
                },
                diagonalStripes: {
                    '0%': { backgroundPosition: '0 0' },
                    '100%': { backgroundPosition: '50px 50px' }
                }
            }
        }
    }
};
