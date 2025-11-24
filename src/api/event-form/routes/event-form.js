export default {
    routes :[{
        method:"POST",
        path:"/event-forms",
        handler:"event-form.create",
        config:{auth:false}
    },{
        method:"GET",
        path:"/event-forms/:Member_ID?",
        handler:"event-form.find",
        config:{auth:false}
    },{
        method:"DELETE",
        path:"/event-forms/:Member_ID?",
        handler:"event-form.delete",
        config:{auth:false}
    },{
        method:"PUT",
        path:"/event-forms/:Member_ID",
        handler:"event-form.update",
        config:{auth:false}
    }]
}