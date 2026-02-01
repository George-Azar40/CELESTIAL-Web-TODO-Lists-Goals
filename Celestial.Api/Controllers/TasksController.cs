using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Celestial.Api.Data;
using Celestial.Api.Models;

using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace Celestial.Api.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class TasksController : ControllerBase
    {
        private readonly CelestialDbContext _context;

        public TasksController(CelestialDbContext context)
        {
            _context = context;
        }

        private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

        [HttpGet]
        public async Task<ActionResult<IEnumerable<CelestialTask>>> GetTasks()
        {
            var userId = GetUserId();
            return await _context.Tasks
                .Where(t => t.UserId == userId)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<CelestialTask>> GetCelestialTask(int id)
        {
            var userId = GetUserId();
            var celestialTask = await _context.Tasks
                .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

            if (celestialTask == null)
            {
                return NotFound();
            }

            return celestialTask;
        }

        [HttpPost]
        public async Task<ActionResult<CelestialTask>> PostCelestialTask(CelestialTask celestialTask)
        {
            var userId = GetUserId();
            
            // Verify goal ownership if goal is specified
            if (celestialTask.GoalId.HasValue)
            {
                var goalExists = await _context.Goals.AnyAsync(g => g.Id == celestialTask.GoalId && g.UserId == userId);
                if (!goalExists) return BadRequest("Invalid Goal ID for this user.");
            }

            celestialTask.UserId = userId;
            _context.Tasks.Add(celestialTask);
            await _context.SaveChangesAsync();

            return CreatedAtAction("GetCelestialTask", new { id = celestialTask.Id }, celestialTask);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> PutCelestialTask(int id, CelestialTask celestialTask)
        {
            if (id != celestialTask.Id)
            {
                return BadRequest();
            }

            var userId = GetUserId();
            if (!await _context.Tasks.AnyAsync(t => t.Id == id && t.UserId == userId))
            {
                return Unauthorized();
            }

            celestialTask.UserId = userId;
            _context.Entry(celestialTask).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!CelestialTaskExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCelestialTask(int id)
        {
            var userId = GetUserId();
            var celestialTask = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
            if (celestialTask == null)
            {
                return NotFound();
            }

            _context.Tasks.Remove(celestialTask);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool CelestialTaskExists(int id)
        {
            return _context.Tasks.Any(e => e.Id == id && e.UserId == GetUserId());
        }
    }
}
