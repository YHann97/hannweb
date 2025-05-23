import React from 'react'

const NoteBox = () => {
  return (
    <div>
<label className="form-control">
  <div className="label">
    <span className="label-text font-bold text-xl">Quick Note</span>
  </div>
  <textarea className="textarea textarea-bordered h-24" placeholder="Input Text"></textarea>
  <div className="label">
    <span className="label-text-alt">{new Date().toLocaleDateString()}</span>
    <span className="label-text-alt"><button className="btn">Submit</button></span>
  </div>
</label>
    </div>
  )
}

export default NoteBox