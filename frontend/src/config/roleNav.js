import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Compass,
  Cpu,
  Globe,
  Landmark,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Package,
  Radio,
  Route,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User,
  Users,
  Warehouse,
} from 'lucide-react';

// Every role gets 1 fixed "Home Page" link (in Layout.jsx) + 14 unique working page links = EXACTLY 15 icons total.
export const ROLE_NAV_CONFIG = {
  admin: {
    label: 'Super Admin',
    badge: 'Tier 0',
    color: '#6366f1',
    groups: [
      {
        label: 'System Control',
        items: [
          { to: '/super-admin/dashboard', label: 'Super Admin', icon: Users },
          { to: '/central/dashboard', label: 'Central Admin', icon: Landmark },
          { to: '/state/dashboard', label: 'State Admin', icon: Building2 },
          { to: '/district/dashboard', label: 'District Admin', icon: MapPin },
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
        ],
      },
      {
        label: 'Platform Modules',
        items: [
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/analytics/dashboard', label: 'Analyst Studio', icon: BarChart3 },
          { to: '/interactive', label: 'Interactive Lab', icon: Radio },
          { to: '/rbac', label: 'Role Hierarchy', icon: Layers },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  gov_authority: {
    label: 'Government Admin',
    badge: 'Tier 1',
    color: '#0284c7',
    groups: [
      {
        label: 'Governance Portals',
        items: [
          { to: '/central/dashboard', label: 'Central Admin', icon: Landmark },
          { to: '/state/dashboard', label: 'State Admin', icon: Building2 },
          { to: '/district/dashboard', label: 'District Admin', icon: MapPin },
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
        ],
      },
      {
        label: 'Regional Intelligence',
        items: [
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/warehouse/dashboard', label: 'Warehouses', icon: Warehouse },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
          { to: '/analytics/dashboard', label: 'Analyst Studio', icon: BarChart3 },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  logistics_manager: {
    label: 'Logistics Operator',
    badge: 'Tier 2',
    color: '#0f766e',
    groups: [
      {
        label: 'Logistics Operations',
        items: [
          { to: '/logistics/dashboard', label: 'Logistics Desk', icon: LayoutDashboard },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet & GPS', icon: Truck },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/warehouse/dashboard', label: 'Warehouses', icon: Warehouse },
        ],
      },
      {
        label: 'Network & Safety',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: Activity },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/driver/dashboard', label: 'Driver Console', icon: Radio },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  warehouse_manager: {
    label: 'Warehouse Manager',
    badge: 'Tier 2',
    color: '#7c3aed',
    groups: [
      {
        label: 'Depot Management',
        items: [
          { to: '/warehouse/dashboard', label: 'Warehouse Desk', icon: Warehouse },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet & GPS', icon: Truck },
          { to: '/logistics/dashboard', label: 'Logistics Desk', icon: LayoutDashboard },
        ],
      },
      {
        label: 'Network & Planning',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: Activity },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  emergency_team: {
    label: 'Emergency Officer',
    badge: 'Tier 1',
    color: '#dc2626',
    groups: [
      {
        label: 'Crisis Response',
        items: [
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/district/dashboard', label: 'District Admin', icon: MapPin },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/routes', label: 'Safe Routes', icon: Route },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
        ],
      },
      {
        label: 'Support & Supply',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/warehouse/dashboard', label: 'Depots & Stock', icon: Warehouse },
          { to: '/logistics/shipments', label: 'Relief Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Rescue Fleet', icon: Truck },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/reports', label: 'Road Reports', icon: ShieldCheck },
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  accessibility_officer: {
    label: 'Analyst / Planner',
    badge: 'Tier 1',
    color: '#059669',
    groups: [
      {
        label: 'Planning & Analytics',
        items: [
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/analytics/dashboard', label: 'Analyst Studio', icon: Cpu },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
        ],
      },
      {
        label: 'Regional Ops',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/warehouse/dashboard', label: 'Warehouses', icon: Warehouse },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
          { to: '/interactive', label: 'Interactive Lab', icon: Radio },
          { to: '/rbac', label: 'Role Hierarchy', icon: Layers },
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  driver: {
    label: 'Transporter / Driver',
    badge: 'Tier 3',
    color: '#d97706',
    groups: [
      {
        label: 'Driver Workspace',
        items: [
          { to: '/driver/dashboard', label: 'Driver Console', icon: Radio },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet & GPS', icon: Truck },
        ],
      },
      {
        label: 'Road & Support',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/warehouse/dashboard', label: 'Warehouses', icon: Warehouse },
          { to: '/reports', label: 'Road Reports', icon: ShieldCheck },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  citizen: {
    label: 'Public / Citizen',
    badge: 'Public',
    color: '#2563eb',
    groups: [
      {
        label: 'Citizen Services',
        items: [
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Search', icon: Route },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/reports', label: 'Road Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Regional Info',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/warehouse/dashboard', label: 'Public Depots', icon: Warehouse },
          { to: '/interactive', label: 'Interactive Lab', icon: Radio },
          { to: '/analytics/dashboard', label: 'Analytics View', icon: BarChart3 },
          { to: '/roadmap', label: 'Dev Roadmap', icon: Layers },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  all: {
    label: 'All Modules',
    badge: '15 Icons',
    color: '#0f766e',
    groups: [
      {
        label: 'Core Operations',
        items: [
          { to: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Optimizer', icon: Route },
          { to: '/logistics/dashboard', label: 'Logistics Desk', icon: Activity },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet & GPS', icon: Truck },
        ],
      },
      {
        label: 'Intelligence & Safety',
        items: [
          { to: '/warehouse/dashboard', label: 'Warehouses', icon: Warehouse },
          { to: '/emergency/dashboard', label: 'Emergency Ops', icon: AlertTriangle },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/accessibility/dashboard', label: 'Accessibility', icon: Compass },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
          { to: '/citizen/dashboard', label: 'Citizen Portal', icon: Globe },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
};

export const ROUTE_TITLES = {
  '/dashboard': 'Regional Command Center',
  '/deployment': 'Production Deployment & Infrastructure',
  '/roadmap': 'Interactive Development Roadmap',
  '/interactive': '10-in-1 Interactive Features Lab',
  '/super-admin/dashboard': 'Super Admin Control Center',
  '/central/dashboard': 'Central Government Administrator',
  '/state/dashboard': 'State Government Administrator',
  '/district/dashboard': 'District Administration Officer',
  '/logistics/dashboard': 'Logistics Operations Dashboard',
  '/logistics/shipments': 'Shipment Management',
  '/logistics/fleet': 'Fleet & Vehicle Management',
  '/routes': 'Route Intelligence & Optimizer',
  '/warehouse/dashboard': 'Warehouse & Inventory Dashboard',
  '/emergency/dashboard': 'Emergency / Disaster Management',
  '/analytics/dashboard': 'Data Analyst & What-If Studio',
  '/driver/dashboard': 'Transporter / Driver Dashboard',
  '/citizen/dashboard': 'Citizen / Customer Dashboard',
  '/accessibility/dashboard': 'Accessibility Officer Dashboard',
  '/map': 'Regional GIS Interactive Map',
  '/accessibility': 'Accessibility Intelligence',
  '/reports': 'Reports & Road Condition Verification',
  '/public': 'Citizen / Public Portal',
  '/profile': 'My Profile & Role Access',
  '/settings': 'Platform & Personal Settings',
  '/shipments': 'Logistics & Fleet Management',
  '/warehouse': 'Smart Warehouse & Inventory',
  '/driver': 'Transporter / Driver Console',
  '/risk-ai': 'AI Disaster Risk & Demand Intelligence',
  '/citizen': 'Citizen Services & Shipment Tracker',
  '/emergencies': 'Emergency Response & Rescue Logistics',
  '/gov': 'Central, State & District Government Portals',
  '/architecture': 'Analyst Studio & MERN+AI+GIS Architecture',
  '/rbac': 'Role Hierarchy, RBAC Matrix & Blueprint',
  '/admin': 'System Administration & Audit Logs',
};
