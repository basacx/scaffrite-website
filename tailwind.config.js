/* Tailwind theme for the Scaffrite site.
   After changing classes in any page, include, layout or script, rebuild the
   stylesheet with `npm run build:css` (see README). */
/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './*.html',
        './_includes/**/*.html',
        './_layouts/**/*.html',
        './_data/**/*.yml',
        './assets/js/**/*.js'
    ],
    theme: {
        extend: {
            colors: {
                'fluoro-orange': '#FF6B00',
                'fluoro-orange-dark': '#E65100',
                'construction-black': '#0A0A0A',
                'construction-gray': '#2A2A2A'
            },
            fontFamily: {
                display: ['"Chakra Petch"', 'system-ui', 'sans-serif'],
                body: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif']
            },
            animation: {
                'slide-up': 'slideUp 0.8s ease-out both',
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
