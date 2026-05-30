Component({
  properties: {
    index: {
      type: Number,
      value: 0,
    },
    completed: {
      type: Boolean,
      value: false,
    },
    time: {
      type: String,
      value: '',
    },
    volume: {
      type: Number,
      value: 0,
    },
  },
  methods: {
    onTap() {
      this.triggerEvent('cuptap', {
        index: this.data.index,
      })
    },
  },
})
