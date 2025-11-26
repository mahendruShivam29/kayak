# Frontend - React + Vite

## Purpose
User-facing single-page application for travel search, booking, and AI-powered recommendations. Built with React and Vite for fast development and production builds.

## Architecture Layer
**Front End** (User Interface)

## Responsibilities
- Travel search interface (flights, hotels, cars)
- Results display with filtering
- Booking workflow
- User authentication (login/register)
- My trips dashboard
- Admin panels (listings management, analytics)
- AI Concierge chat interface
- Real-time notifications via WebSocket

## Technology Stack
- **Framework**: React 18+
- **Build Tool**: Vite
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **State Management**: React Context API (or Redux - TODO)
- **Styling**: CSS Modules / Tailwind CSS (TODO: choose approach)
- **Testing**: Vitest + React Testing Library

## Application Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | Home | Search interface |
| `/results` | Results | Flight/hotel/car listings |
| `/bookings` | Bookings | User's trip history |
| `/booking/:id` | BookingDetail | Individual booking details |
| `/login` | Login | Authentication |
| `/register` | Register | User registration |
| `/admin` | AdminDashboard | Admin home |
| `/admin/listings` | ListingsManagement | Manage flights/hotels/cars |
| `/admin/analytics` | Analytics | Business intelligence |
| `/concierge` | Concierge | AI chat interface |

## Project Structure

```
frontend/
├── public/              # Static assets
├── src/
│   ├── main.jsx        # App entry point
│   ├── App.jsx         # Root component with router
│   ├── pages/          # Route components
│   │   ├── Home.jsx
│   │   ├── Results.jsx
│   │   ├── Bookings.jsx
│   │   ├── Login.jsx
│   │   ├── AdminDashboard.jsx
│   │   └── Concierge.jsx
│   ├── components/     # Reusable components
│   │   ├── Header.jsx
│   │   ├── SearchForm.jsx
│   │   ├── FilterPanel.jsx
│   │   ├── FlightCard.jsx
│   │   └── HotelCard.jsx
│   ├── api/            # API client
│   │   └── client.js
│   ├── hooks/          # Custom React hooks
│   │   └── useWebSocket.js
│   ├── utils/          # Utilities
│   └── styles/         # Global styles
└── tests/              # Vitest tests
```

## API Client

```javascript
// src/api/client.js
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor: Add auth token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;

// API functions
export const searchFlights = (params) => 
  apiClient.get('/listings/flights/search', { params });

export const searchHotels = (params) => 
  apiClient.get('/listings/hotels/search', { params });

export const createBooking = (data) => 
  apiClient.post('/bookings', data);

export const login = (credentials) => 
  apiClient.post('/users/login', credentials);

export const register = (userData) => 
  apiClient.post('/users/register', userData);
```

## WebSocket Hook

```javascript
// src/hooks/useWebSocket.js
import { useEffect, useState, useCallback } from 'react';

export function useWebSocket(userId) {
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    if (!userId) return;

    const websocket = new WebSocket('ws://localhost:8001/events');

    websocket.onopen = () => {
      console.log('WebSocket connected');
      setConnected(true);
      websocket.send(JSON.stringify({ userId, action: 'subscribe' }));
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setMessages((prev) => [...prev, data]);
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      setConnected(false);
    };

    setWs(websocket);

    return () => {
      websocket.close();
    };
  }, [userId]);

  const sendMessage = useCallback((message) => {
    if (ws && connected) {
      ws.send(JSON.stringify(message));
    }
  }, [ws, connected]);

  return { connected, messages, sendMessage };
}
```

## Example Components

### Search Form (Stubbed)
```jsx
// src/components/SearchForm.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SearchForm() {
  const [searchType, setSearchType] = useState('flights');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Navigate to results with query params
    const params = new URLSearchParams({
      type: searchType,
      from: origin,
      to: destination,
      date: date
    });
    
    navigate(`/results?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit}>
      <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
        <option value="flights">Flights</option>
        <option value="hotels">Hotels</option>
        <option value="cars">Cars</option>
      </select>
      
      <input
        type="text"
        placeholder="From"
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
        required
      />
      
      <input
        type="text"
        placeholder="To"
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        required
      />
      
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />
      
      <button type="submit">Search</button>
    </form>
  );
}
```

### Concierge Page (Stubbed)
```jsx
// src/pages/Concierge.jsx
import { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import apiClient from '../api/client';

export default function Concierge() {
  const userId = localStorage.getItem('userId');
  const { connected, messages } = useWebSocket(userId);
  const [query, setQuery] = useState('');
  const [bundles, setBundles] = useState([]);

  const handleSearch = async () => {
    try {
      const response = await apiClient.post('/concierge/bundles/search', {
        intent: { query, userId, passengers: 1 },
        constraints: {
          // TODO: Extract constraints from natural language
          origin: 'SFO',
          destination: 'NYC',
          departureDate: '2025-12-01',
          returnDate: '2025-12-03',
          passengers: 1,
          maxBudget: 1000
        }
      });
      
      setBundles(response.data);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  return (
    <div>
      <h1>AI Travel Concierge</h1>
      
      <div>WebSocket: {connected ? '🟢 Connected' : '🔴 Disconnected'}</div>
      
      <div>
        <textarea
          placeholder="Describe your trip (e.g., 'Weekend getaway to NYC under $1000')"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button onClick={handleSearch}>Search Bundles</button>
      </div>
      
      <div>
        <h2>Recommended Bundles</h2>
        {bundles.map((bundle) => (
          <div key={bundle.bundleId}>
            <h3>${bundle.totalPrice} - Fit Score: {bundle.fitScore}</h3>
            <p>{bundle.summary}</p>
          </div>
        ))}
      </div>
      
      <div>
        <h2>Real-time Notifications</h2>
        {messages.map((msg, i) => (
          <div key={i}>{JSON.stringify(msg)}</div>
        ))}
      </div>
    </div>
  );
}
```

## Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev
# Access: http://localhost:3000

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm test
```

## Environment Variables

Create `.env` file:
```env
VITE_API_GATEWAY_URL=http://localhost:4000/api
VITE_WEBSOCKET_URL=ws://localhost:8001
```

## package.json

```json
{
  "name": "travel-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest",
    "lint": "eslint src --ext js,jsx",
    "lint:fix": "eslint src --ext js,jsx --fix"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.2"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0",
    "@testing-library/react": "^14.1.2",
    "eslint": "^8.55.0"
  }
}
```

## vite.config.js

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }
  }
});
```

## Dockerfile

```dockerfile
FROM node:18-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
```

## Future Enhancements

- [ ] Add state management (Redux or Zustand)
- [ ] Implement authentication context
- [ ] Add error boundary components
- [ ] Implement loading states and skeletons
- [ ] Add form validation (React Hook Form + Zod)
- [ ] Implement responsive design
- [ ] Add accessibility (ARIA labels)
- [ ] Implement progressive web app (PWA)
- [ ] Add analytics tracking
- [ ] Implement i18n (internationalization)
