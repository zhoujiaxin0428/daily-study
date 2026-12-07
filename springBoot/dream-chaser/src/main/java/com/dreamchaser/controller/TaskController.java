
package com.dreamchaser.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.dreamchaser.common.Result;
import com.dreamchaser.dto.TaskCreateRequest;
import com.dreamchaser.dto.TaskLockUpdateRequest;
import com.dreamchaser.dto.TaskPageQuery;
import com.dreamchaser.entity.Task;
import com.dreamchaser.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import com.dreamchaser.dto.TaskUpdateRequest;
import java.util.List;

@RestController
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // 查询任务
    @GetMapping("/tasks")
    public Result<List<Task>> getTasks() {
        return Result.success(taskService.getAllTasks());
    }

    // 创建任务
    @PostMapping("/tasks")
    public Result<Task> createTask(
            @Valid @RequestBody TaskCreateRequest request) {

        Task task = taskService.createTask(request.getName());

        return Result.success(task);
    }

    // 修改任务
    @PutMapping("/tasks/{id}")
    public Result<Boolean> updateTask(
            @PathVariable Integer id,
            @Valid @RequestBody TaskUpdateRequest request
    ) {

        boolean updated = taskService.updateTask(
                id,
                request.getName(),
                request.getCompleted(),
                request.getVersion()
        );

        return Result.success(updated);
    }

    // 删除任务
    @DeleteMapping("/tasks/{id}")
    public Result<Boolean> deleteTask(
            @PathVariable Integer id) {

        boolean deleted = taskService.deleteTask(id);

        return Result.success(deleted);
    }

    // 测试异常处理（测试完可以删除）
    @GetMapping("/test-error")
    public String testError() {
        String name = null;
        return name.toString();
    }

    @GetMapping("/tasks/page")
    public Result<IPage<Task>> getTaskPage(
            @ModelAttribute TaskPageQuery query) {

        return Result.success(taskService.getTaskPage(query));
    }

    @PutMapping("/tasks/{id}/lock")
    public Result<Boolean> updateTaskWithPessimisticLock(
            @PathVariable Integer id,
            @Valid @RequestBody TaskLockUpdateRequest request
    ) {

        boolean updated = taskService.updateTaskWithPessimisticLock(
                id,
                request.getName(),
                request.getCompleted()
        );

        return Result.success(updated);
    }
}
