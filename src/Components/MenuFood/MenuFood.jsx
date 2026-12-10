import React, { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  BookOpen,
  Coffee,
  Pencil,
  ImagePlus,
  Plus,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import './MenuFood.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const categories = [
  { value: 'Coffee', label: 'Coffee' },
  { value: 'Tea', label: 'Tea' },
  { value: 'Dessert', label: 'Dessert' },
  { value: 'Cold drink', label: 'Cold drink' },
  { value: 'Snack', label: 'Snack' },
  { value: 'Mocktails', label: 'Mocktails' },
  { value: 'Milkshakes', label: 'Milkshakes' },
  { value: 'Soups', label: 'Soups' },
  { value: 'Sandwiches', label: 'Sandwiches' },
  { value: 'Momos', label: 'Momos' },
  { value: 'Burger', label: 'Burger' },
  { value: 'Fries', label: 'Fries' },
  { value: 'Pizza', label: 'Pizza' },
  { value: 'Corns', label: 'Corns' },
  { value: 'Maggie', label: 'Maggie' },
  { value: 'Pasta', label: 'Pasta' },
  { value: 'Paratha', label: 'Paratha' },
]

const emptyForm = {
  name: '',
  category: 'Coffee',
  price: '',
  description: '',
  image: '',
  isAvailable: true,
}

const formatCategory = (category) => categories.find((item) => item.value === category)?.label || category

const MenuFood = ({ activePage, onNavigate, token, onSessionExpired }) => {
  const [items, setItems] = useState([])
  const [formData, setFormData] = useState(emptyForm)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const isView = activePage === 'View Food'
  const availableCount = items.filter((item) => item.isAvailable !== false).length

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/menu`)
      const data = await response.json()
      if (!response.ok || !data.success || !Array.isArray(data.data)) {
        throw new Error(data.message || 'Could not load menu items.')
      }
      setItems(data.data)
    } catch (fetchError) {
      console.error('Failed to load menu items:', fetchError)
      setError(fetchError.message || 'Could not load menu items.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const changeTab = (page) => {
    setFeedback('')
    setError('')
    setEditingId(null)
    setFormData(emptyForm)
    onNavigate(page)
  }

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setFeedback('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setSaving(true)
    setFeedback('')
    setError('')
    try {
      const response = await fetch(
        `${API_URL}/menu${editingId ? `/${encodeURIComponent(editingId)}` : ''}`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formData,
            price: Number(formData.price),
          }),
        }
      )
      const data = await response.json()
      if (response.status === 401) {
        onSessionExpired()
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not save this menu item.')
      }

      setFormData(emptyForm)
      setEditingId(null)
      setFeedback(editingId ? 'Food item updated.' : 'Food item added.')
      await fetchItems()
      onNavigate('View Food')
    } catch (saveError) {
      console.error('Failed to save menu item:', saveError)
      setError(saveError.message || 'Could not save this menu item.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (item) => {
    setEditingId(item._id)
    setFormData({
      name: item.name || '',
      category: item.category || 'Coffee',
      price: item.price ?? '',
      description: item.description || '',
      image: item.image || '',
      isAvailable: item.isAvailable !== false,
    })
    setFeedback('')
    setError('')
    onNavigate('Add Food')
  }

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setFeedback('')
    setError('')
    try {
      const response = await fetch(`${API_URL}/menu/${encodeURIComponent(item._id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (response.status === 401) {
        onSessionExpired()
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not delete this menu item.')
      }
      if (editingId === item._id) {
        setEditingId(null)
        setFormData(emptyForm)
      }
      setFeedback('Food item deleted.')
      await fetchItems()
    } catch (deleteError) {
      console.error('Failed to delete menu item:', deleteError)
      setError(deleteError.message || 'Could not delete this menu item.')
    }
  }

  return (
    <section className="menu-food-page">
      <div className="menu-food-heading">
        <div>
          <div className="menu-food-eyebrow">
            <UtensilsCrossed size={15} aria-hidden="true" />
            <span>MENU MANAGEMENT</span>
          </div>
          <h1>Menu Food</h1>
          <p>Add food items to your cafe menu or review the current menu list.</p>
        </div>
        {isView && (
          <button className="menu-food-primary-button" type="button" onClick={() => changeTab('Add Food')}>
            <Plus size={17} aria-hidden="true" />
            Add food item
          </button>
        )}
      </div>

      <div className="menu-food-summary" aria-label="Menu summary">
        <div className="menu-food-summary-card">
          <span className="menu-food-summary-icon"><BookOpen size={18} aria-hidden="true" /></span>
          <span className="menu-food-summary-label">Total menu items</span>
          <strong>{items.length}</strong>
        </div>
        <div className="menu-food-summary-card">
          <span className="menu-food-summary-icon is-available"><BadgeCheck size={18} aria-hidden="true" /></span>
          <span className="menu-food-summary-label">Available now</span>
          <strong>{availableCount}</strong>
        </div>
        <div className="menu-food-summary-note">
          <Coffee size={18} aria-hidden="true" />
          <span>Keep your menu fresh by updating item availability and details.</span>
        </div>
      </div>

      <div className="menu-food-tabs" role="tablist" aria-label="Food menu actions">
        <button
          className={`menu-food-tab${!isView ? ' is-active' : ''}`}
          id="add-food-tab"
          type="button"
          role="tab"
          aria-selected={!isView}
          aria-controls="menu-food-panel"
          onClick={() => changeTab('Add Food')}
        >
          <Plus size={16} aria-hidden="true" />
          Add Food
        </button>
        <button
          className={`menu-food-tab${isView ? ' is-active' : ''}`}
          id="view-food-tab"
          type="button"
          role="tab"
          aria-selected={isView}
          aria-controls="menu-food-panel"
          onClick={() => changeTab('View Food')}
        >
          <BookOpen size={16} aria-hidden="true" />
          View Food
          <span className="menu-food-tab-count">{items.length}</span>
        </button>
      </div>

      <div className="menu-food-panel" id="menu-food-panel" role="tabpanel" aria-labelledby={isView ? 'view-food-tab' : 'add-food-tab'}>
        {feedback && (
          <p className="menu-food-feedback" role="status">
            <BadgeCheck size={16} aria-hidden="true" />
            {feedback}
          </p>
        )}
        {error && (
          <p className="menu-food-error" role="alert">
            {error}
          </p>
        )}

        {isView ? (
          <div className="menu-food-list">
            <div className="menu-food-list-heading">
              <div>
                <h2>Food menu</h2>
                <p>{items.length} items in your menu</p>
              </div>
              <span className="menu-food-list-label">Updated just now</span>
            </div>
            {loading ? (
              <div className="menu-food-empty">
                <Coffee size={28} aria-hidden="true" />
                <h3>Loading menu items...</h3>
              </div>
            ) : items.length > 0 ? (
              <div className="menu-food-table-wrap">
                <table className="menu-food-table">
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col">Category</th>
                      <th scope="col">Price</th>
                      <th scope="col">Availability</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="menu-food-item-cell">
                            {item.image ? (
                              <img className="menu-food-thumbnail" src={item.image} alt="" />
                            ) : (
                              <span className="menu-food-thumbnail menu-food-thumbnail-placeholder">
                                <Coffee size={17} aria-hidden="true" />
                              </span>
                            )}
                            <span className="menu-food-item-copy">
                              <strong>{item.name}</strong>
                              <span>{item.description}</span>
                            </span>
                          </div>
                        </td>
                        <td><span className="menu-food-category">{formatCategory(item.category)}</span></td>
                        <td className="menu-food-price">₹{Number(item.price).toFixed(2)}</td>
                        <td>
                          <span className={`menu-food-status${item.isAvailable === false ? ' is-unavailable' : ' is-available'}`}>
                            <span aria-hidden="true" />
                            {item.isAvailable === false ? 'Unavailable' : 'Available'}
                          </span>
                        </td>
                        <td>
                          <div className="menu-food-row-actions">
                            <button type="button" onClick={() => handleEdit(item)} aria-label={`Edit ${item.name}`}>
                              <Pencil size={14} aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              className="menu-food-delete-button"
                              type="button"
                              onClick={() => handleDelete(item)}
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="menu-food-empty">
                <Coffee size={28} aria-hidden="true" />
                <h3>No food items yet</h3>
                <p>Add your first item to start building the menu.</p>
                <button className="menu-food-primary-button" type="button" onClick={() => changeTab('Add Food')}>
                  <Plus size={16} aria-hidden="true" />
                  Add food item
                </button>
              </div>
            )}
          </div>
        ) : (
          <form className="menu-food-form" onSubmit={handleSubmit}>
            <div className="menu-food-form-heading">
              <div>
                <h2>{editingId ? 'Edit food item' : 'Add a food item'}</h2>
                <p>{editingId ? 'Update the details shown on your customer menu.' : 'Enter the details that will appear on your customer menu.'}</p>
              </div>
              <span className="menu-food-required-note">* Required fields</span>
            </div>

            <div className="menu-food-form-grid">
              <label className="menu-food-field">
                <span>Food name <b>*</b></span>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Hazelnut Latte"
                  maxLength={100}
                  required
                />
              </label>

              <label className="menu-food-field">
                <span>Category <b>*</b></span>
                <select name="category" value={formData.category} onChange={handleChange} required>
                  {categories.map((category) => (
                    <option value={category.value} key={category.value}>{category.label}</option>
                  ))}
                </select>
              </label>

              <label className="menu-food-field">
                <span>Price (₹) <b>*</b></span>
                <div className="menu-food-price-input">
                  <span>₹</span>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </label>

              <label className="menu-food-field">
                <span>Image URL <small>Optional</small></span>
                <div className="menu-food-image-input">
                  <ImagePlus size={16} aria-hidden="true" />
                  <input
                    type="url"
                    name="image"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="https://example.com/food.jpg"
                  />
                </div>
              </label>

              <label className="menu-food-field menu-food-description-field">
                <span>Description <b>*</b></span>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the ingredients or what makes this item special"
                  rows="4"
                  maxLength={500}
                  required
                />
              </label>
            </div>

            <label className="menu-food-availability">
              <input
                type="checkbox"
                name="isAvailable"
                checked={formData.isAvailable}
                onChange={handleChange}
              />
              <span className="menu-food-checkbox" aria-hidden="true"><BadgeCheck size={15} /></span>
              <span>
                <strong>Available for customers</strong>
                <small>Customers can see and order this item.</small>
              </span>
            </label>

            <div className="menu-food-form-footer">
              <p>Items will appear on the customer website menu.</p>
              <div>
                <button className="menu-food-secondary-button" type="button" onClick={() => changeTab('View Food')}>
                  Cancel
                </button>
                <button className="menu-food-primary-button" type="submit" disabled={saving}>
                  {editingId ? <Pencil size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
                  {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add food item'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
      <p className="menu-food-demo-note">Changes are saved to MongoDB and appear on the customer menu.</p>
    </section>
  )
}

export default MenuFood
