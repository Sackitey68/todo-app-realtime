const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

const formatTimestamp = () => {
  return new Date().toISOString();
};

const logger = {
  info: (message, meta = {}) => {
    console.log(
      `${colors.gray}[${formatTimestamp()}]${colors.reset} ${colors.blue}INFO${colors.reset}  ${message}`,
      Object.keys(meta).length ? meta : ''
    );
  },

  success: (message, meta = {}) => {
    console.log(
      `${colors.gray}[${formatTimestamp()}]${colors.reset} ${colors.green}SUCCESS${colors.reset} ${message}`,
      Object.keys(meta).length ? meta : ''
    );
  },

  warn: (message, meta = {}) => {
    console.warn(
      `${colors.gray}[${formatTimestamp()}]${colors.reset} ${colors.yellow}WARN${colors.reset}  ${message}`,
      Object.keys(meta).length ? meta : ''
    );
  },

  error: (message, meta = {}) => {
    console.error(
      `${colors.gray}[${formatTimestamp()}]${colors.reset} ${colors.red}ERROR${colors.reset} ${message}`,
      Object.keys(meta).length ? meta : ''
    );
  },

  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `${colors.gray}[${formatTimestamp()}]${colors.reset} ${colors.cyan}DEBUG${colors.reset} ${message}`,
        Object.keys(meta).length ? meta : ''
      );
    }
  },
};

module.exports = logger;