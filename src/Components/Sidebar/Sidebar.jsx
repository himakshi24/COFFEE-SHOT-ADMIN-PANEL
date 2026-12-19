import React, { useState } from 'react'
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  Store,
  Tags,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import './Sidebar.css'

const managementGroups = [
  {
    label: 'Menu Management',
    icon: UtensilsCrossed,
    items: [
      { label: 'Menu Food', icon: UtensilsCrossed, items: ['Add Food', 'View Food'] },
      { label: 'Menu Offer', icon: Tags, items: ['Add Offer', 'View Offers'] },
    ],
  },
  {
    label: 'Event Management',
    icon: CalendarDays,
    items: ['View Events', 'Event Requests & Responses', 'Event Launch Requests'],
  },
  {
    label: 'Franchise Management',
    icon: Store,
    items: ['Cafe Details'],
  },
  {
    label: 'Reviews & Ratings',
    icon: MessageSquareText,
    items: ['Food Reviews', 'Event Reviews'],
  },
]

const Sidebar = ({ activePage, isOpen, onClose, onNavigate, onLogout }) => {
  const [managementOpen, setManagementOpen] = useState(true)
  const [openGroups, setOpenGroups] = useState({
    'Menu Management': true,
    'Menu Food': true,
    'Menu Offer': true,
    'Event Management': true,
    'Franchise Management': true,
    'Reviews & Ratings': true,
  })

  const toggleGroup = (group) => {
    setOpenGroups((current) => ({ ...current, [group]: !current[group] }))
  }

  return (
    <>
      <button
        className={`sidebar-backdrop${isOpen ? ' is-open' : ''}`}
        type="button"
        aria-label="Close admin navigation"
        tabIndex={isOpen ? 0 : -1}
        onClick={onClose}
      />
      <aside className={`sidebar${isOpen ? ' is-mobile-open' : ''}`} id="admin-sidebar">
        <div className="sidebar-mobile-header">
          <strong>Admin menu</strong>
          <button type="button" className="sidebar-mobile-close" aria-label="Close admin navigation" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      <nav className="sidebar-navigation" aria-label="Admin navigation">
        <button
          className={`sidebar-link sidebar-dashboard${activePage === 'Dashboard' ? ' is-active' : ''}`}
          type="button"
          aria-current={activePage === 'Dashboard' ? 'page' : undefined}
          onClick={() => onNavigate('Dashboard')}
        >
          <LayoutDashboard size={19} aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <div className="sidebar-section">
          <button
            className="sidebar-section-toggle"
            type="button"
            aria-expanded={managementOpen}
            onClick={() => setManagementOpen((open) => !open)}
          >
            <span>Management</span>
            {managementOpen
              ? <ChevronDown size={16} aria-hidden="true" />
              : <ChevronRight size={16} aria-hidden="true" />}
          </button>

          {managementOpen && (
            <div className="sidebar-groups">
              {managementGroups.map(({ label, icon: Icon, items }) => {
                const isOpen = openGroups[label]
                const groupId = `sidebar-group-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

                return (
                  <section className="sidebar-group" key={label}>
                    <button
                      className="sidebar-group-toggle"
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={groupId}
                      onClick={() => toggleGroup(label)}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                      {isOpen
                        ? <ChevronDown className="sidebar-group-chevron" size={14} aria-hidden="true" />
                        : <ChevronRight className="sidebar-group-chevron" size={14} aria-hidden="true" />}
                    </button>
                    {isOpen && (
                      <div className="sidebar-submenu" id={groupId}>
                        {items.map((item) => {
                          if (typeof item === 'string') {
                            return (
                              <button
                                className={`sidebar-sublink${activePage === item ? ' is-active' : ''}`}
                                type="button"
                                key={item}
                                aria-current={activePage === item ? 'page' : undefined}
                                onClick={() => onNavigate(item)}
                              >
                                <span className="sidebar-submenu-marker" aria-hidden="true" />
                                <span>{item}</span>
                              </button>
                            )
                          }

                          const SubgroupIcon = item.icon
                          const isSubgroupOpen = openGroups[item.label]
                          const subgroupId = `sidebar-subgroup-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

                          return (
                            <div className="sidebar-nested-group" key={item.label}>
                              <button
                                className="sidebar-nested-toggle"
                                type="button"
                                aria-expanded={isSubgroupOpen}
                                aria-controls={subgroupId}
                                onClick={() => toggleGroup(item.label)}
                              >
                                <SubgroupIcon size={15} aria-hidden="true" />
                                <span>{item.label}</span>
                                {isSubgroupOpen
                                  ? <ChevronDown size={13} aria-hidden="true" />
                                  : <ChevronRight size={13} aria-hidden="true" />}
                              </button>
                              {isSubgroupOpen && (
                                <div className="sidebar-nested-menu" id={subgroupId}>
                                  {item.items.map((subitem) => (
                                    <button
                                      className={`sidebar-sublink${activePage === subitem ? ' is-active' : ''}`}
                                      type="button"
                                      key={subitem}
                                      aria-current={activePage === subitem ? 'page' : undefined}
                                      onClick={() => onNavigate(subitem)}
                                    >
                                      <span className="sidebar-submenu-marker" aria-hidden="true" />
                                      <span>{subitem}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button
          className={`sidebar-link${activePage === 'Settings' ? ' is-active' : ''}`}
          type="button"
          aria-current={activePage === 'Settings' ? 'page' : undefined}
          onClick={() => onNavigate('Settings')}
        >
          <Settings size={19} aria-hidden="true" />
          <span>Settings</span>
        </button>
        <button className="sidebar-link sidebar-logout" type="button" onClick={onLogout}>
          <LogOut size={19} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
      </aside>
    </>
  )
}

export default Sidebar
