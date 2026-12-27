Component({
  /**
   * 组件的属性列表
   */
  properties: {
    photo: {
      type: Object,
      value: {}
    },
    showTags: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    
  },

  /**
   * 组件的方法列表
   */
  methods: {
    onTap() {
      const photoId = this.properties.photo.id
      this.triggerEvent('tap', { id: photoId })
    },
    
    previewImage() {
      const url = this.properties.photo.coverImage
      wx.previewImage({
        current: url,
        urls: [url]
      })
    }
  }
}) 