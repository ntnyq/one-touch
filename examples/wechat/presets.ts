const favorites = ['湖泊', '海岸', '夜景']

Page({
  data: {
    images: ['/lake.svg', '/coast.svg', '/night.svg'],
    current: 0,
    showPhoto: false,
    sheet: true,
    favorites: [...favorites],
  },
  change(event: { detail: { current: number } }) {
    this.setData({
      current: event.detail.current,
    })
  },
  preview() {
    this.setData({
      showPhoto: true,
    })
  },
  closePreview() {
    this.setData({
      showPhoto: false,
    })
  },
  showSheet() {
    this.setData({
      sheet: true,
    })
  },
  hideSheet() {
    this.setData({
      sheet: false,
    })
  },
  removeFavorite(event: { currentTarget: { dataset: { name: string } } }) {
    this.setData({
      favorites: this.data.favorites.filter(
        name => name !== event.currentTarget.dataset.name,
      ),
    })
  },
  restore() {
    this.setData({
      favorites: [...favorites],
    })
  },
})
